"""Exercise the real compression slider and page-matched local preview."""
import io, os, tempfile
from pathlib import Path
from urllib.parse import urlparse
import pymupdf as fitz
from PIL import Image
from playwright.sync_api import sync_playwright
from pypdf import PdfReader

BASE=os.getenv("PDFTOOLS_TEST_URL","http://127.0.0.1:4185/")
with tempfile.TemporaryDirectory() as directory, sync_playwright() as p:
    d=Path(directory)
    pdf=d/'scanned-test.pdf'
    doc=fitz.open()
    for page_num in range(1,4):
        page=doc.new_page(width=612,height=792)
        img=Image.effect_noise((900,1200),50+page_num*10).convert('RGB')
        buf=io.BytesIO();img.save(buf,format='PNG')
        page.insert_image(fitz.Rect(25,80,587,750),stream=buf.getvalue())
        page.insert_text((30,50),f'Selectable text {page_num}',fontsize=24)
    doc.save(pdf);doc.close()
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':960},accept_downloads=True)
    requests=[];errors=[]
    page.on('request',lambda r:requests.append((r.method,r.url)))
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(BASE+'#compress')
    slider=page.get_by_role('slider',name='Compression strength')
    assert slider.input_value()=='0'
    page.locator('input[type=file]').set_input_files(pdf)
    page.get_by_role('img',name='Preview of page 1',exact=True).wait_for(timeout=30000)
    page.get_by_role('img',name='Compressed page 1',exact=True).wait_for()
    # The lossless comparison is an identical canvas copy.
    page.wait_for_function("() => {const [a,b]=document.querySelectorAll('.compression-paper canvas');return a&&b&&a.width>1&&b.width===a.width&&a.toDataURL()===b.toDataURL()}")
    assert 'Calculated on save' in page.locator('.compression-summary').inner_text()
    def compress(filename):
        page.get_by_role('button',name='Compress PDF',exact=True).click()
        page.get_by_role('heading',name='Ready to download').wait_for(timeout=60000)
        with page.expect_download() as dl: page.get_by_role('button',name='Download',exact=False).click()
        dst=d/filename;dl.value.save_as(dst)
        return dst
    lossless=compress('lossless.pdf')
    assert all('Selectable text' in p.extract_text() for p in PdfReader(lossless).pages)
    # Moving the slider renders actual JPEG previews using the same settings as the exporter.
    slider.fill('20')
    page.wait_for_function("() => {const i=document.querySelector('.compression-paper img');return i&&i.complete&&i.naturalWidth>0}")
    width20=page.locator('.compression-paper img').evaluate('i=>i.naturalWidth')
    summary20=page.locator('.compression-summary').inner_text()
    assert 'Est. output' in summary20 and '~' in summary20
    mild=compress('mild.pdf')
    slider.fill('100')
    page.wait_for_function("() => {const i=document.querySelector('.compression-paper img');return i&&i.complete&&i.naturalWidth>0&&i.naturalWidth<600}")
    summary100=page.locator('.compression-summary').inner_text()
    assert summary20!=summary100
    assert page.locator('.compression-paper img').evaluate('i=>i.naturalWidth')<width20
    strong=compress('strong.pdf')
    assert strong.stat().st_size < mild.stat().st_size < pdf.stat().st_size
    reader=PdfReader(strong)
    assert len(reader.pages)==3 and not any(p.extract_text().strip() for p in reader.pages)
    assert all(float(p.mediabox.width)==612 and float(p.mediabox.height)==792 for p in reader.pages)
    page.get_by_role('button',name='Preview output',exact=True).click()
    page.get_by_role('heading',name='Output preview').wait_for()
    page.locator('.canvas-slot canvas').wait_for()
    page.get_by_role('button',name='View source',exact=True).click()
    # Switching pages and rapid slider updates cannot show a stale preview.
    page.get_by_role('button',name='Go to page 2').click()
    for level in ['5','80','30','95']:slider.fill(level)
    page.get_by_role('img',name='Compressed page 2',exact=True).wait_for(timeout=30000)
    page.wait_for_function("() => {const i=document.querySelector('.compression-paper img');return i&&i.complete&&i.naturalWidth>0&&i.naturalWidth<600}")
    assert 'page 2 of 3' in page.locator('.compression-caption').inner_text()
    # Mobile slider and previews remain available without page-wide horizontal overflow.
    page.set_viewport_size({'width':390,'height':844})
    assert slider.is_visible()
    assert page.get_by_role('img',name='Preview of page 2',exact=True).is_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.get_by_role('button',name='Zoom in').click()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    if os.getenv('PDFTOOLS_COMPRESS_SCREENSHOT'):page.screenshot(path=os.environ['PDFTOOLS_COMPRESS_SCREENSHOT'],full_page=True)
    # The exporter never gives the user a file larger than the original.
    tiny=d/'tiny.pdf';doc=fitz.open();doc.new_page().insert_text((70,70),'Small selectable PDF');doc.save(tiny);doc.close()
    page.locator('input[type=file]').set_input_files(tiny)
    slider.fill('100')
    unchanged=compress('unchanged.pdf')
    assert unchanged.read_bytes()==tiny.read_bytes()
    assert 'Original bytes returned unchanged' in page.locator('.result').inner_text()
    assert not errors,errors
    origin=urlparse(BASE).netloc
    assert all(method=='GET' and (urlparse(url).netloc==origin or url.startswith(('blob:','data:'))) for method,url in requests),requests
    print(f'PASS compression slider, matched previews, lossless text, strong compression ({pdf.stat().st_size:,} → {strong.stat().st_size:,} bytes), page changes, mobile, no file uploads',flush=True)
    browser.close()
