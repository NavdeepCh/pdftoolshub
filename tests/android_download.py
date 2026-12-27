"""Verify the mobile Android promotion and both direct download links."""
import os, hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
base=os.getenv('PDFTOOLS_TEST_URL','http://127.0.0.1:4185/')
apk=Path('public/downloads/PDFToolsHub-Android.apk')
sha=hashlib.sha256(apk.read_bytes()).hexdigest()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'],
        proxy={'server':os.environ['HTTPS_PROXY']} if base.startswith('https') and 'HTTPS_PROXY' in os.environ else None)
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page.set_default_timeout(60000)
    requests=[]
    page.on('request',lambda r: requests.append(r.url))
    page.goto(base,wait_until='networkidle')
    promo=page.locator('.android-promo')
    for w in [320,360,375,390,412,430,768,844]:
        page.set_viewport_size({'width':w,'height':390 if w==844 else 844})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert promo.evaluate('p=>p.scrollWidth<=p.clientWidth && p.nextElementSibling.classList.contains("m-tile")')
        assert promo.locator('a').bounding_box()['height']>=44
        assert promo.evaluate('p=>Array.from(p.parentElement.children).indexOf(p)===9')
        if w in (320,360,390):promo.screenshot(path='/tmp/promo'+str(w)+'.png')
    page.set_viewport_size({'width':390,'height':844})
    page.emulate_media(color_scheme='dark')
    promo.screenshot(path='/tmp/promoDark.png')
    assert not any(url.endswith('.apk') for url in requests)
    def download(link):
        assert link.get_attribute('href')=='./downloads/'+apk.name
        with page.expect_download() as event:link.click()
        assert event.value.suggested_filename==apk.name
        assert hashlib.sha256(event.value.path().read_bytes()).hexdigest()==sha
    download(promo.locator('a'))
    page.get_by_label('Open navigation').click()
    download(page.get_by_role('dialog').get_by_text('Download Android APK',exact=False))
    page.get_by_label('Close',exact=True).click()
    page.get_by_label('Find a tool').fill('merge')
    assert promo.count()==0
    laptop=browser.new_page(viewport={'width':1366,'height':768})
    laptop.goto(base)
    laptop.locator('.wp-download').wait_for()
    assert not laptop.locator('a[href$=".apk"]').count()
    print('PASS mobile layout, both APK downloads, SHA-256, no preload, search and desktop')
    browser.close()
