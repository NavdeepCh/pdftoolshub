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
    assert page.locator('.tool-card').count()==35
    assert page.locator('.future-tool').count()==0
    assert page.locator('.future-status').filter(has_text='In progress').count()==0
    assert 'nav-collapsed' in page.locator('.app-shell').get_attribute('class')
    assert page.get_by_text('Private by design. No uploads.', exact=True).is_visible()
    page.set_viewport_size({'width':1440,'height':768})
    row_three=page.locator('.tool-tile').nth(11).bounding_box()
    assert row_three['y']+row_three['height']<=768, row_three
    page.set_viewport_size({'width':1440,'height':960})
    captions=page.locator('.sidebar .nav-group .nav-item>span')
    assert captions.all_text_contents()==['All tools','Organize','Convert','Edit','Optimize','Read','Security','Favorites','Recent']
    assert all(c.is_visible() for c in captions.all())
    assert page.locator('.sidebar .nav-group .nav-item').first.evaluate("el=>getComputedStyle(el).flexDirection")=='column'
    page.locator('.nav-group').get_by_role('button',name='Convert',exact=True).click()
    assert page.locator('.tool-card').count()==12
    page.locator('.nav-group').get_by_role('button',name='All tools',exact=True).click()
    page.get_by_role('button',name='Expand sidebar').click()
    assert page.locator('.sidebar .nav-group .nav-item').first.evaluate("el=>getComputedStyle(el).flexDirection")=='row'
    assert page.locator('.sidebar .nav-tool-link').count()==0
    print('PASS labeled collapsed category navigation',flush=True)
    page.get_by_role('button',name='Add favorite Merge PDF').click()
    page.get_by_role('button',name='Favorites',exact=True).click()
    assert page.locator('.tool-card').count()==1
    page.get_by_role('button',name='Remove favorite Merge PDF').click()
    assert page.locator('.tool-card').count()==0
    page.locator('.nav-group').get_by_role('button',name='All tools',exact=True).click()
    page.locator('.nav-group').get_by_role('button',name='Security',exact=True).click()
    assert page.locator('.tool-card').count()==3 and page.locator('.future-tool').count()==0
    page.locator('.nav-group').get_by_role('button',name='All tools',exact=True).click()
    page.locator('.filters').get_by_role('button',name='Convert',exact=True).click()
    assert page.locator('.tool-card').count()==12
    page.locator('.filters').get_by_role('button',name='All tools',exact=True).click()
    page.get_by_role('textbox',name='Find a tool').fill('merge')
    assert page.locator('.tool-card').count()==1
    page.get_by_role('button',name='Clear search').click()
    page.wait_for_load_state('networkidle')
    assert any(r.url.endswith('/art/folded-sky.webp') and r.response().ok for r in requests)
    with page.expect_response('**/art/folded-sky-dusk.webp') as dusk:
        page.get_by_role('button',name='Switch to dark mode').click()
    assert dusk.value.ok
    assert page.locator('html').get_attribute('data-theme')=='dark'
    page.get_by_role('button',name='Switch to light mode').click()
    if os.getenv('PDFTOOLS_SCREENSHOT'):page.screenshot(path=os.environ['PDFTOOLS_SCREENSHOT'],full_page=True)
    # Use a fresh cache to detect even hidden banner downloads on mobile.
    phone=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    phone.on('pageerror',lambda e: errors.append(str(e)))
    artwork=[]
    phone.on('request',lambda r: artwork.append(r.url) if '/art/' in r.url else None)
    phone.goto(BASE,wait_until='networkidle')
    tiles=phone.locator('.m-tile')
    def tap(name):phone.get_by_role('button',name=name,exact=True).click()
    assert tiles.count()==35
    tap('File privacy')
    assert 'never uploaded' in phone.get_by_role('dialog').inner_text()
    tap('Close')
    for width,height in [(320,640),(360,740),(375,812),(390,844),(412,915),(430,932),(680,850),(844,390),(768,1024),(1024,768)]:
        phone.set_viewport_size({'width':width,'height':height})
        assert phone.locator('.landscape').count()==0
        assert phone.evaluate('document.documentElement.scrollWidth <= innerWidth')
        ninth=tiles.nth(8).bounding_box()
        if height>=640:assert ninth['y']+ninth['height']<=phone.locator('nav').bounding_box()['y']
        assert tiles.first.bounding_box()['y']==tiles.nth(2).bounding_box()['y']
        assert phone.locator('.windows-promo').bounding_box()['y']>=ninth['y']+ninth['height']
    phone.set_viewport_size({'width':390,'height':844})
    tap('Open navigation');tap('List view')
    assert phone.locator('.list-view .m-tile').count()==35
    tap('Convert');assert tiles.count()==12
    tap('Open navigation');tap('Grid view')
    tap('Categories');tap('All tools')
    find=phone.get_by_label('Find a tool')
    find.fill('shrink');assert tiles.all_text_contents()==['Compress PDF']
    find.fill('nonexistent');assert phone.get_by_text('No matching tools').is_visible()
    tap('Clear search')
    tap('Open navigation');tap('Dark mode');tap('Close')
    tiles.first.hover();phone.mouse.down();phone.wait_for_timeout(600);phone.mouse.up()
    tap('Add to favorites')
    phone.reload(wait_until='networkidle')
    assert phone.locator('html').get_attribute('data-theme')=='dark'
    tap('Favorites');assert tiles.all_text_contents()==['Merge PDF']
    tiles.first.click();tap('Remove favorite Merge PDF');tap('Back to tools')
    assert tiles.count()==0
    phone.reload(wait_until='networkidle')
    tap('Recent');assert tiles.all_text_contents()==['Merge PDF']
    tap('Clear recent tools');assert tiles.count()==0
    tap('Open navigation');tap('Light mode');tap('Close')
    assert not artwork,artwork
    phone.close()
    print('PASS compact phone layout, grid/list, filters, no mobile artwork, desktop day/dusk',flush=True)
    if os.getenv('MOBILE_TOOLS'):page.set_viewport_size({'width':390,'height':844})
    def setup(tool,paths):
        page.goto(BASE+'#'+tool);page.locator('.workspace').wait_for()
        page.locator('input[type=file]').set_input_files([str(f) for f in paths])
        if tool!='jpgpdf':
            page.locator('.pager').first.wait_for(timeout=30000)
            page.get_by_role('img',name='Preview of page 1').wait_for(timeout=30000)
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
    page.get_by_role('button',name='Preview output',exact=True).click()
    page.get_by_role('heading',name='Output preview').wait_for()
    page.get_by_role('img',name='Preview of page 1').wait_for()
    page.get_by_role('button',name='Go to page 4',exact=True).click()
    page.get_by_role('img',name='Preview of page 4').wait_for()
    page.get_by_role('button',name='View source',exact=True).click()
    page.get_by_role('heading',name='Document preview').wait_for()
    print('PASS actual output preview and thumbnail navigation',flush=True)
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
    setup('preview',[a]);page.locator('.canvas-slot canvas').wait_for();page.get_by_role('button',name='Go to page 3',exact=True).click();page.get_by_role('img',name='Preview of page 3').wait_for()
    page.get_by_role('button',name='Previous page',exact=True).click();page.get_by_role('img',name='Preview of page 2').wait_for()
    page.get_by_role('button',name='Zoom in',exact=True).click();assert page.get_by_text('125%',exact=True).is_visible()
    page.get_by_role('button',name='Reset zoom',exact=True).click();assert page.get_by_text('100%',exact=True).is_visible()
    if os.getenv('PDFTOOLS_EDITOR_SCREENSHOT'):page.screenshot(path=os.environ['PDFTOOLS_EDITOR_SCREENSHOT'],full_page=True)
    print('PASS preview',flush=True)
    page.goto(BASE+'#home');page.set_viewport_size({'width':390,'height':844});page.locator('.m-tile').first.wait_for()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.get_by_role('button',name='Open navigation').click()
    assert page.get_by_role('dialog').is_visible()
    page.get_by_role('button',name='Close',exact=True).click()
    assert not page.get_by_role('dialog').is_visible()
    if os.getenv('PDFTOOLS_MOBILE_SCREENSHOT'):page.screenshot(path=os.environ['PDFTOOLS_MOBILE_SCREENSHOT'],full_page=True)
    setup('sign',[a])
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    if os.getenv('PDFTOOLS_MOBILE_EDITOR_SCREENSHOT'):page.screenshot(path=os.environ['PDFTOOLS_MOBILE_EDITOR_SCREENSHOT'],full_page=True)
    assert not errors,errors
    assert not any(r.method not in ['GET','HEAD'] for r in requests)
    print('PASS responsive layout, filters, search, themes and no upload requests')
    browser.close()
