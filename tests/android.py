"""Run the APK assets in Chromium with mocked Android content and save callbacks."""
import base64, json, os, zipfile, mimetypes
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import pymupdf as fitz
with zipfile.ZipFile('android/build/PDFToolsHub-Android.apk') as apk,sync_playwright() as pw:
    assert 'classes.dex' in apk.namelist()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':360,'height':740},has_touch=True,is_mobile=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    files=[]
    for letter in 'AB':
        doc=fitz.open()
        pg=doc.new_page()
        pg.insert_text((50,55),'Document '+letter)
        files.append(doc.tobytes())
    base='https://appassets.androidplatform.net/index.html'
    def route(r):
        u=urlparse(r.request.url)
        assert u.netloc=='appassets.androidplatform.net' and r.request.method=='GET'
        if u.path=='/selection':
            r.fulfill(content_type='application/json',body=json.dumps(names))
        elif u.path.startswith('/input/'):
            r.fulfill(content_type='application/pdf',body=files[int(u.path[-1])])
        else:
            r.fulfill(content_type=mimetypes.guess_type(u.path)[0] or 'application/octet-stream',body=apk.read('assets/site'+u.path))
    p.route('**/*',route)
    p.add_init_script("""delete Promise.withResolvers;window.parts=[];window.HubAndroid={
    choose(name,mime){window.savedName=name;window.onHubSave(!window.cancelSave)},
    write(chunk,last){window.parts.push(chunk);return true}
    }""")
    p.goto(base)
    p.locator('.m-tile').first.wait_for()
    assert p.locator('.m-tile').count()==35 and not p.locator('.windows-promo').count()
    names=['first.pdf']
    p.goto(base+'?view=1')
    p.get_by_role('img',name='Preview of page 1').wait_for()
    assert p.locator('.workspace h1').inner_text()=='PDF viewer'
    p.goto(base+'?share=1')
    p.get_by_role('dialog').get_by_text('Compress PDF').click()
    p.get_by_role('img',name='Preview of page 1').wait_for()
    names.append('second.pdf')
    p.goto(base+'?share=1')
    p.get_by_role('dialog').get_by_text('Merge PDF').click()
    p.locator('.file-row').nth(1).wait_for()
    p.locator('.settings .primary').click()
    save=p.get_by_text('Save to device')
    p.evaluate('window.cancelSave=true')
    save.click()
    assert not p.evaluate('window.parts')
    p.evaluate('window.cancelSave=false')
    save.click()
    p.get_by_text('File saved.',exact=True).wait_for()
    pdf=fitz.open(stream=b''.join(map(base64.b64decode,p.evaluate('window.parts'))),filetype='pdf')
    assert [pg.get_text().strip() for pg in pdf]==['Document A','Document B']
    assert not errors,errors
    browser.close()
    print('PASS APK assets, viewer, single share, multiple share, cancellation, saved merge contents')
