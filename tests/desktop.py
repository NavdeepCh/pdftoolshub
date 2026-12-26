import os,time,subprocess,urllib.request,hashlib
from pathlib import Path
import pymupdf as fitz
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:4197/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox'])
 t=b.new_page(viewport={'width':1440,'height':850})
 t.goto(base);t.locator('.desktop-banner').wait_for()
 t.screenshot(path='/tmp/home.png')
 links=t.locator('.tool-card').evaluate_all('a=>a.map(e=>[e.href,e.querySelector("strong").innerText])')
 assert len(set(url for url,name in links))==35
 for url,name in links:
  t.goto(url);t.locator('.workspace h1').wait_for(timeout=5000)
  assert t.locator('.workspace h1').inner_text()==name and name in t.title(),name
 print('35 standalone pages OK')
 t.goto(base);t.locator('.tool-card').first.click();t.go_back();t.locator('.desktop-banner').click()
 t.get_by_text('Download for Windows',exact=True).wait_for();t.screenshot(path='/tmp/desk.png')
 with t.expect_download() as d:t.get_by_text('Download for Windows',exact=True).click()
 data=d.value.path().read_bytes()
 assert data[:2]==b'MZ' and hashlib.sha256(data).hexdigest()==Path('dist/downloads/PDFToolsHub-Windows-x64.exe.sha256').read_text().split()[0]
 print('Download OK',len(data))
 t.set_viewport_size({'width':390,'height':844});assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
 doc=fitz.open();doc.new_page().insert_text((30,50),'sample');doc.save('/tmp/sample-desktop.pdf');doc.close()
 with subprocess.Popen(['go','test','-v','-run','TestLocal'],cwd='desktop',env={**os.environ,'TEST_SELECTION':'/tmp/sample-desktop.pdf'},stdout=subprocess.PIPE,text=True) as proc:
  try:
   for line in proc.stdout:
    if line.startswith('http://'):break
   url=line.strip();assert url.startswith('http://127.0.0.1:'),url
   t.goto(url);t.locator('.file-row').nth(1).wait_for(timeout=10000)
   t.locator('.settings .primary').click();t.get_by_text('Ready to download',exact=True).wait_for(timeout=15000)
   with t.expect_download() as d:t.get_by_role('button',name='Download file').click()
   assert len(fitz.open(stream=d.value.path().read_bytes(),filetype='pdf'))==2
   print('Desktop bridge merged two files')
  finally:proc.kill()
 b.close()
