"""Browser tests for all Phase 2 tools; synthetic local files only.
Every network request must be a local static asset retrieval; external URLs and uploads fail."""
import os, io, tempfile, zipfile, datetime, subprocess, shutil
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
import pymupdf as fitz
from pypdf import PdfReader
from docx import Document
from openpyxl import Workbook,load_workbook
from pptx import Presentation
from pptx.util import Inches
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.serialization.pkcs12 import serialize_key_and_certificates
from cryptography.x509.oid import NameOID

BASE=os.getenv('PDFTOOLS_TEST_URL','http://127.0.0.1:4185/')
origin=urlparse(BASE).netloc
def text(f):return '\n'.join(p.extract_text() or '' for p in PdfReader(str(f)).pages)
with tempfile.TemporaryDirectory() as temp,sync_playwright() as p:
 d=Path(temp)
 # Selectable text, aligned table, image and annotated form fixtures.
 a=d/'sample.pdf';b=d/'changed.pdf';scan=d/'scan.pdf';form=d/'form.pdf';imagepdf=d/'image.pdf';damaged=d/'damaged.pdf'
 for f,word in [(a,'CONFIDENTIAL'),(b,'CHANGED')]:
  doc=fitz.open();pg=doc.new_page(width=600,height=800)
  pg.insert_text((70,90),word,fontsize=20);pg.insert_text((70,140),'Item',fontsize=14);pg.insert_text((300,140),'Quantity',fontsize=14);pg.insert_text((70,180),'Apple',fontsize=14);pg.insert_text((300,180),'42',fontsize=14);doc.save(f);doc.close()
 im=Image.new('RGB',(950,350),'white');draw=ImageDraw.Draw(im)
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',45);draw.text((35,75),'PRIVATE OCR SAMPLE',fill='black',font=font);draw.text((35,165),'English text stays local.',fill='black',font=font)
 buf=io.BytesIO();im.save(buf,format='PNG');doc=fitz.open();pg=doc.new_page(width=475,height=175);pg.insert_image(pg.rect,stream=buf.getvalue());doc.save(scan);doc.close()
 im=Image.new('RGB',(100,70),'#d47823');buf=io.BytesIO();im.save(buf,format='PNG');doc=fitz.open();pg=doc.new_page();pg.insert_image(fitz.Rect(40,40,140,110),stream=buf.getvalue());doc.save(imagepdf);doc.close()
 doc=fitz.open();pg=doc.new_page();widget=fitz.Widget();widget.field_name='Full name';widget.field_type=fitz.PDF_WIDGET_TYPE_TEXT;widget.rect=fitz.Rect(40,50,250,85);pg.add_widget(widget);doc.save(form);doc.close()
 raw=a.read_bytes();import re
 damaged.write_bytes(re.sub(rb'startxref\s+\d+',b'startxref\n1',raw))
 word=d/'word.docx';w=Document();w.add_heading('Local Word conversion',0);w.add_paragraph('PRIVATE WORD BODY');w.save(word)
 excel=d/'table.xlsx';wb=Workbook();ws=wb.active;ws.append(['Item','Quantity']);ws.append(['Apple',42]);wb.save(excel)
 ppt=d/'slides.pptx';prs=Presentation();slide=prs.slides.add_slide(prs.slide_layouts[0]);slide.shapes.title.text='PRIVATE SLIDE TEXT';slide.placeholders[1].text='Local subtitle';prs.save(ppt)
 key=rsa.generate_private_key(public_exponent=65537,key_size=2048);name=x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,'PDFToolsHub Test')]);now=datetime.datetime.now(datetime.timezone.utc)
 cert=x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key()).serial_number(x509.random_serial_number()).not_valid_before(now-datetime.timedelta(days=1)).not_valid_after(now+datetime.timedelta(days=10)).sign(key,hashes.SHA256())
 p12=d/'test.p12';p12.write_bytes(serialize_key_and_certificates(b'Test',key,cert,None,serialization.BestAvailableEncryption(b'certpass')))
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True);errors=[];network=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 def check_request(r):
  u=urlparse(r.url)
  if u.scheme in ('http','https') and (u.netloc!=origin or r.method not in ['GET','HEAD'] or r.post_data):network.append((r.method,r.url))
 page.on('request',check_request)
 page.route('**/*',lambda route:route.abort() if urlparse(route.request.url).scheme in ('http','https') and (urlparse(route.request.url).netloc!=origin or route.request.method not in ['GET','HEAD']) else route.continue_())
 mobile=os.getenv('MOBILE_TOOLS')
 if mobile:page.set_viewport_size({'width':390,'height':844})
 def setup(id,files):
  page.goto(BASE+'#'+id);page.locator('.workspace').wait_for()
  page.get_by_label('Choose local files').set_input_files([str(f) for f in files])
 def run(id,files,settings=None,custom=None,timeout=90000):
  setup(id,files)
  for k,v in (settings or {}).items():
   if mobile and k=='Left (%)':page.get_by_role('button',name='Edit region').click()
   inp=page.get_by_role('textbox',name='Comment',exact=True) if k=='Comment' else page.get_by_label(k,exact=False)
   if isinstance(v,tuple):inp.select_option(v[0])
   elif isinstance(v,bool):inp.set_checked(v)
   else:inp.fill(str(v))
  if page.locator('.m-region[open]').count():page.get_by_role('button',name='Done',exact=True).click()
  if custom:custom(page)
  action=page.locator('.settings .primary')
  action.click(timeout=30000)
  try:
   page.locator(".result, .error").first.wait_for(timeout=timeout)
   assert page.locator('.result').count(),page.locator('.work-side').inner_text()

  except Exception:
   print('FAILED',id,page.locator('.work-side').inner_text(),errors,network,flush=True);raise
  with page.expect_download() as event:page.get_by_role('button',name='Download file').click()
  dl=event.value;path=d/(id+'-'+dl.suggested_filename);dl.save_as(path)
  print('PASS',id,path.name,path.stat().st_size,flush=True);return path
 result=run('pdfword',[a]);assert 'CONFIDENTIAL' in '\n'.join(p.text for p in Document(result).paragraphs)
 result=run('wordpdf',[word]);assert 'PRIVATE WORD BODY' in text(result),text(result)
 result=run('pdfexcel',[a]);wb=load_workbook(result);assert any('Apple' in str(c.value) for r in wb.active.iter_rows() for c in r);assert wb.active['B3'].value==42, list(wb.active.values)
 result=run('excelpdf',[excel]);assert 'Apple' in text(result) and '42' in text(result),text(result)
 result=run('pdfppt',[a]);assert len(Presentation(result).slides)==1
 result=run('pptpdf',[ppt]);assert 'PRIVATE SLIDE TEXT' in text(result),text(result)
 result=run('ocr',[scan],timeout=180000);assert 'PRIVATE OCR SAMPLE' in text(result),text(result)
 result=run('edittext',[a],{'Find exact text':'CONFIDENTIAL','Replace with':'PUBLIC'});assert 'PUBLIC' in text(result) and 'CONFIDENTIAL' not in text(result)
 result=run('annotate',[a],{'Annotation type':('highlight',),'Left (%)':8,'Top (%)':7,'Width (%)':35,'Height (%)':7});assert 'CONFIDENTIAL' in text(result)
 result=run('annotate',[a],{'Annotation type':('comment',),'Comment':'Local note','Left (%)':10,'Top (%)':30,'Width (%)':35,'Height (%)':7});assert 'Local note' in text(result)
 result=run('redact',[a],{'Left (%)':8,'Top (%)':7,'Width (%)':45,'Height (%)':7})
 assert 'CONFIDENTIAL' not in text(result) and b'CONFIDENTIAL' not in result.read_bytes()
 with fitz.open(result) as rd:
  pix=rd[0].get_pixmap();assert pix.pixel(90,80)[:3]==(0,0,0),pix.pixel(90,80)
 protected=run('protect',[a],{'New PDF password':'test-password-123'});rr=PdfReader(protected);assert rr.is_encrypted and rr.decrypt('test-password-123');assert rr.trailer['/Encrypt']['/V']==5 and rr.trailer['/Encrypt']['/Length']==256
 result=run('unlock',[protected],{'PDF password':'test-password-123'});assert not PdfReader(result).is_encrypted and 'CONFIDENTIAL' in text(result)
 setup('unlock',[protected]);page.get_by_label('PDF password',exact=True).fill('wrong');page.locator('.settings .primary').click();page.get_by_role('alert').wait_for(timeout=90000);assert 'incorrect password' in page.get_by_role('alert').inner_text()
 result=run('repair',[damaged]);assert 'CONFIDENTIAL' in text(result)
 result=run('compare',[a,b]);assert 'CHANGED' in result.read_text() and 'CONFIDENTIAL' in result.read_text()
 result=run('forms',[form],custom=lambda p:p.get_by_label('Full name',exact=True).fill('Test Person'));assert list(PdfReader(result).get_fields().values())[0]['/V']=='Test Person'
 signed=run('certsign',[a],{'Certificate password':'certpass','Signing reason':'Test'},custom=lambda p:p.get_by_label('Certificate (.p12 or .pfx)',exact=True).set_input_files(str(p12)))
 result=run('certsign',[signed],{'Operation':('verify',)});assert 'Cryptographic integrity: VALID' in result.read_text(),result.read_text()
 raw_signed=signed.read_bytes();modified=raw_signed.replace(b'/Reason (Test)',b'/Reason (Tost)',1)
 assert modified!=raw_signed
 tampered=d/'tampered.pdf';tampered.write_bytes(modified)
 result=run('certsign',[tampered],{'Operation':('verify',)});assert 'Cryptographic integrity: FAILED' in result.read_text(),result.read_text()
 if shutil.which('pdfsig'):
  external=subprocess.run(['pdfsig',str(signed)],capture_output=True,text=True);assert 'Signature is Valid' in external.stdout,external.stdout
 result=run('extractimages',[imagepdf]);with_zip=zipfile.ZipFile(result);names=with_zip.namelist();assert len(names)==1 and Image.open(io.BytesIO(with_zip.read(names[0]))).size==(100,70)
 result=run('batch',[a,b],{'Batch operation':('rotate',)});z=zipfile.ZipFile(result);assert len(z.namelist())==3;assert all(PdfReader(io.BytesIO(z.read(n))).pages[0].rotation==90 for n in z.namelist() if n.endswith('.pdf'))
 assert not errors,errors
 assert not network,network
 print('PASS all 18 tools, 0 external/upload requests; crypto, OCR, Office, redaction, forms, batch outputs verified',flush=True)
 browser.close()
