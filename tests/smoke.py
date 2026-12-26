"""Local browser smoke test. All inputs are synthetic."""
import io, os, tempfile, zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import pymupdf as fitz
from pypdf import PdfReader
BASE=os.getenv("PDFTOOLS_TEST_URL","http://127.0.0.1:4185/")
def reader(path): return PdfReader(str(path))
with tempfile.TemporaryDirectory() as directory, sync_playwright() as p:
    d=Path(directory)
    a=d/'sample.pdf'; b=d/'second.pdf'; img=d/'sample.png'
    for output, labels in [(a,['Alpha first page','Bravo second page','Charlie third page']),(b,['Delta fourth page'])]:
        doc=fitz.open()
        for label in labels:
            page=doc.new_page();page.insert_text((70,70),label,fontsize=20)
        doc.set_metadata({'title':'Original test title','author':'Test author'})
        doc.save(str(output));doc.close()
    Image.new('RGB',(128,96),'#aabbcc').save(img)
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':960},accept_downloads=True)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    requests=[]
    page.on('request',lambda r: requests.append(r))
    page.goto(BASE)
    page.get_by_role('heading',name='Make PDFs work for you.').wait_for()
    assert page.locator('.tool-card').count()==17
    page.get_by_role('button',name='Convert',exact=True).click()
    assert page.locator('.tool-card').count()==4
    page.get_by_role('button',name='All tools',exact=True).click()
    page.get_by_role('textbox',name='Find a tool').fill('merge')
    assert page.locator('.tool-card').count()==1
    page.get_by_role('button',name='Clear search').click()
    page.get_by_role('button',name='Switch to dark mode').click()
    assert page.locator('html').get_attribute('data-theme')=='dark'
    page.get_by_role('button',name='Switch to light mode').click()
    if os.getenv('PDFTOOLS_SCREENSHOT'):page.screenshot(path=os.environ['PDFTOOLS_SCREENSHOT'],full_page=True)
    def setup(tool,paths):
        page.goto(BASE+'#'+tool);page.locator('.workspace').wait_for()
        page.locator('input[type=file]').set_input_files([str(f) for f in paths])
        if tool!='jpgpdf':page.locator('.pager').wait_for(timeout=30000)
    def run(tool,paths=[a],settings=None):
        setup(tool,paths)
        for name,value in (settings or {}).items():
            loc=page.get_by_label(name,exact=False)
            if isinstance(value,tuple):loc.select_option(value[0])
            else:loc.fill(str(value))
        page.locator('.settings .primary').click()
        page.get_by_text('Ready to download',exact=True).wait_for(timeout=60000)
        with page.expect_download() as download:
            page.get_by_role('button',name='Download file').click()
        download=download.value;path=d/(tool+'-'+download.suggested_filename);download.save_as(path)
        print('PASS',tool,path.stat().st_size,flush=True);return path
    assert len(reader(run('merge',[a,b])).pages)==4
    with zipfile.ZipFile(run('split')) as z:
        assert len(z.namelist())==3
        assert all(len(PdfReader(io.BytesIO(z.read(n))).pages)==1 for n in z.namelist())
    assert len(reader(run('compress')).pages)==3
    out=reader(run('rotate',settings={'Rotation':('90',)}))
    assert out.pages[0].rotation==90
    assert 'Charlie' in reader(run('organize',settings={'New page order':'3, 1'})).pages[0].extract_text()
    assert len(reader(run('extract',settings={'Pages (optional)':'2-3'})).pages)==2
    assert len(reader(run('delete',settings={'Pages to remove':'2'})).pages)==2
    assert len(reader(run('jpgpdf',[img])).pages)==1
    for tool,ext in [('pdfjpg','.jpg'),('pdfpng','.png')]:
        with zipfile.ZipFile(run(tool)) as z:
            assert len(z.namelist())==3
            for name in z.namelist():
                assert name.endswith(ext);im=Image.open(io.BytesIO(z.read(name)));im.verify()
    assert 'Alpha first page' in run('text').read_text()
    assert 'Testing Name' in reader(run('sign',settings={'Signature text':'Testing Name'})).pages[0].extract_text()
    assert 'DRAFT' in reader(run('watermark',settings={'Watermark text':'DRAFT'})).pages[0].extract_text()
    assert '1' in reader(run('numbers')).pages[0].extract_text()
    assert float(reader(run('crop')).pages[0].cropbox.left)==18
    assert reader(run('metadata',settings={'Title':'Updated title'})).metadata.title=='Updated title'
    setup('preview',[a]);page.locator('.canvas-slot canvas').wait_for();page.get_by_role('button',name='Next page').click();page.get_by_role('img',name='Preview of page 2').wait_for();print('PASS preview',flush=True)
    page.goto(BASE+'#home');page.set_viewport_size({'width':390,'height':844});page.locator('.tool-card').first.wait_for()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    if os.getenv('PDFTOOLS_MOBILE_SCREENSHOT'):page.screenshot(path=os.environ['PDFTOOLS_MOBILE_SCREENSHOT'],full_page=True)
    assert not errors,errors
    assert not any(r.method not in ['GET','HEAD'] for r in requests)
    print('PASS responsive layout, filters, search, themes and no upload requests')
    browser.close()
