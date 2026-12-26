import {PDFDocument, StandardFonts, degrees, rgb, type PDFPage} from 'pdf-lib';
import {zipSync} from 'fflate';
import {parsePages,type ToolId} from './tools';
export type Options={pages:string;angle:number;compression:number;text:string;opacity:number;position:string;title:string;author:string;subject:string;keywords:string;margin:number;signature:string;scale:number;mode:string;password:string;find:string;regionX:number;regionY:number;regionW:number;regionH:number;formValues:Record<string,string>;flatten:boolean;certificate:File|null};
export type Result={name:string;bytes:Uint8Array;mime:string;note?:string};
export const defaultOptions:Options={pages:'',angle:90,compression:0,text:'',opacity:0.25,position:'bottom-right',title:'',author:'',subject:'',keywords:'',margin:18,signature:'',scale:1.5,mode:'',password:'',find:'',regionX:10,regionY:10,regionW:80,regionH:10,formValues:{},flatten:false,certificate:null};
const pdfType='application/pdf';
const stem=(s:string)=>s.replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|]/g,'_')||'document';
const load=(f:File)=>f.arrayBuffer().then(b=>PDFDocument.load(b,{updateMetadata:false,throwOnInvalidObject:true}));
async function save(doc:PDFDocument,name:string,note?:string):Promise<Result>{const bytes=await doc.save({useObjectStreams:true,addDefaultPage:false});const check=await PDFDocument.load(bytes,{updateMetadata:false});if(!check.getPageCount())throw Error('The output has no pages.');return {name:name+'.pdf',bytes,mime:pdfType,note};}
async function subset(doc:PDFDocument,indices:number[]){const out=await PDFDocument.create();for(const page of await out.copyPages(doc,indices))out.addPage(page);return out;}
function zip(files:Record<string,Uint8Array>,name:string):Result{return {name:name+'.zip',bytes:zipSync(files,{level:1}),mime:'application/zip'};}
function position(page:PDFPage,position:string,w:number,h:number){
 const box=page.getCropBox(),rotation=((page.getRotation().angle%360)+360)%360,sw=rotation===90||rotation===270?box.height:box.width,sh=rotation===90||rotation===270?box.width:box.height;
 const u=position==='center'?(sw-w)/2:position.endsWith('left')?18:position.endsWith('center')?(sw-w)/2:sw-w-18;
 const v=position==='center'?(sh-h)/2:position.startsWith('top')?sh-h-18:18;
 if(w>sw-10||h>sh-10)throw Error('Text or image does not fit this page.');
 const [x,y]=rotation===90?[box.width-v,u]:rotation===180?[box.width-u,box.height-v]:rotation===270?[v,box.height-u]:[u,v];
 return {x:x+box.x,y:y+box.y,rotate:degrees(rotation)};
}
async function imageToPdf(files:File[]){const doc=await PDFDocument.create();for(const file of files){let data=new Uint8Array(await file.arrayBuffer()),image;
 if(file.type==='image/jpeg'||/\.jpe?g$/i.test(file.name))image=await doc.embedJpg(data);
 else if(file.type==='image/png'||/\.png$/i.test(file.name))image=await doc.embedPng(data);
 else{const bitmap=await createImageBitmap(file);if(bitmap.width*bitmap.height>40_000_000){bitmap.close();throw Error('Image is too large to convert safely.');}const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;canvas.getContext('2d')!.drawImage(bitmap,0,0);bitmap.close();const {canvasBlob}=await import('./render');image=await doc.embedPng(new Uint8Array(await (await canvasBlob(canvas)).arrayBuffer()));}
 const scale=Math.min(1,1500/Math.max(image.width,image.height)),w=image.width*scale,h=image.height*scale;const page=doc.addPage([w,h]);page.drawImage(image,{x:0,y:0,width:w,height:h});}return save(doc,'images');}
export async function inspect(file:File){const doc=await load(file);return {count:doc.getPageCount(),title:doc.getTitle()||'',author:doc.getAuthor()||'',subject:doc.getSubject()||'',keywords:doc.getKeywords()||''};}
export async function runTool(id:ToolId,files:File[],o:Options,onProgress:(s:string)=>void=()=>{}):Promise<Result>{
 if(!files.length)throw Error('Choose a file first.');
 const name=stem(files[0].name);onProgress('Reading document…');
 if(['pdfword','wordpdf','pdfexcel','excelpdf','pdfppt','pptpdf'].includes(id)){
  const office=await import('./office');const actions={pdfword:office.pdfToWord,wordpdf:office.wordToPdf,pdfexcel:office.pdfToExcel,excelpdf:office.excelToPdf,pdfppt:office.pdfToPpt,pptpdf:office.pptToPdf};return actions[id as keyof typeof actions](files[0],onProgress);
 }
 if(id==='ocr')return (await import('./ocr')).recognizePdf(files[0],onProgress);
 if(id==='protect'||id==='unlock'||id==='repair')return (await import('./security')).qpdf(files[0],id,o.password,onProgress);
 if(id==='certsign')return (await import('./security')).certificateSign(files[0],o,onProgress);
 if(id==='edittext'||id==='annotate'||id==='redact'||id==='compare'||id==='forms'||id==='extractimages'||id==='batch'){
  const a=await import('./advanced');
  if(id==='edittext')return a.editText(files[0],o,onProgress);
  if(id==='annotate')return a.annotate(files[0],o);
  if(id==='redact')return a.redact(files[0],o,onProgress);
  if(id==='compare')return a.comparePdfs(files,onProgress);
  if(id==='forms')return a.fillForms(files[0],o);
  if(id==='extractimages')return a.extractImages(files[0],onProgress);
  return a.batch(files,o,onProgress);
 }

 if(id==='jpgpdf')return imageToPdf(files);
 if(id==='merge'){const out=await PDFDocument.create();for(const file of files){const doc=await load(file);onProgress('Combining '+file.name+'…');for(const page of await out.copyPages(doc,doc.getPageIndices()))out.addPage(page);}return save(out,'merged');}
 if(id==='pdfjpg'||id==='pdfpng'||id==='text'||(id==='compress'&&o.compression>0)){
 const {openRender,renderPage,canvasBlob}=await import('./render'),doc=await openRender(files[0]);
 try{
 if(id==='text'){const texts:string[]=[];for(let i=1;i<=doc.numPages;i++){onProgress('Extracting page '+i+' of '+doc.numPages+'…');const p=await doc.getPage(i),t=await p.getTextContent();texts.push(t.items.map(item=>'str'in item?item.str+(item.hasEOL?'\n':' '):'').join('').trim());p.cleanup();}if(!texts.some(s=>s.trim()))throw Error('No selectable text found. Run OCR PDF first for scanned documents.');return {name:name+'.txt',bytes:new TextEncoder().encode(texts.join('\n\n\f\n\n')),mime:'text/plain;charset=utf-8',note:'Text follows the PDF reading order; complex layouts may need adjustment.'};}
 if(id==='compress'){const out=await PDFDocument.create(),{compressPage}=await import('./compression');for(let i=1;i<=doc.numPages;i++){onProgress('Compressing page '+i+' of '+doc.numPages+'…');const {blob,width,height}=await compressPage(doc,i,o.compression);const img=await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));out.addPage([width,height]).drawImage(img,{x:0,y:0,width,height});}
 const result=await save(out,name+'-compressed','Image-based compression removes selectable text, links, forms and signatures.');if(result.bytes.length>=files[0].size)return {name:name+'.pdf',bytes:new Uint8Array(await files[0].arrayBuffer()),mime:pdfType,note:'Compression did not reduce this file. Original bytes returned unchanged.'};return result;}
 const outputs:Record<string,Uint8Array>={},ext=id==='pdfpng'?'png':'jpg',mime=id==='pdfpng'?'image/png':'image/jpeg';
 for(let i=1;i<=doc.numPages;i++){onProgress('Rendering page '+i+' of '+doc.numPages+'…');const {canvas}=await renderPage(doc,i,o.scale,3200);outputs[name+'-'+String(i).padStart(3,'0')+'.'+ext]=new Uint8Array(await (await canvasBlob(canvas,mime,0.92)).arrayBuffer());canvas.width=canvas.height=1;}
 const keys=Object.keys(outputs);return keys.length===1?{name:keys[0],bytes:outputs[keys[0]],mime}:zip(outputs,name+'-'+ext);
 }finally{await doc.destroy();}
 }
 const doc=await load(files[0]),total=doc.getPageCount();if(!total)throw Error('PDF has no pages.');
 if(id==='split'){const picks=parsePages(o.pages,total),out:Record<string,Uint8Array>={};for(const i of [...new Set(picks)]){onProgress('Splitting page '+(i+1)+'…');out[name+'-page-'+(i+1)+'.pdf']=(await save(await subset(doc,[i]),'page')).bytes;}return zip(out,name+'-split');}
 if(id==='extract'||id==='organize'||id==='delete'){let picks=parsePages(o.pages,total,id!=='delete');if(id==='delete'){const gone=new Set(picks);picks=doc.getPageIndices().filter(i=>!gone.has(i));}if(!picks.length)throw Error('At least one page must remain.');return save(await subset(doc,picks),name+'-'+id);}
 if(id==='compress'){const result=await save(doc,name+'-optimized','Lossless structural optimization; image quality is unchanged.');return result.bytes.length<files[0].size?result:{name:name+'.pdf',bytes:new Uint8Array(await files[0].arrayBuffer()),mime:pdfType,note:'No smaller lossless result was found. Original bytes returned unchanged.'};}
 if(id==='rotate'){for(const n of new Set(parsePages(o.pages,total))){const p=doc.getPage(n);p.setRotation(degrees(((p.getRotation().angle+o.angle)%360+360)%360));}}
 if(id==='crop'){for(const n of new Set(parsePages(o.pages,total))){const p=doc.getPage(n),b=p.getCropBox(),m=o.margin;if(!Number.isFinite(m)||m<0||m*2>=Math.min(b.width,b.height))throw Error('Crop margin must be smaller than half the page dimensions.');p.setCropBox(b.x+m,b.y+m,b.width-2*m,b.height-2*m);}}
 if(id==='metadata'){doc.setTitle(o.title);doc.setAuthor(o.author);doc.setSubject(o.subject);doc.setKeywords(o.keywords.split(',').map(s=>s.trim()).filter(Boolean));}
 if(id==='sign'){
 const indices=[...new Set(parsePages(o.pages,total))];if(o.signature){const b=await (await fetch(o.signature)).arrayBuffer(),img=await doc.embedPng(b);for(const n of indices){const p=doc.getPage(n),w=Math.min(145,img.width),h=w*img.height/img.width;p.drawImage(img,{...position(p,o.position,w,h),width:w,height:h});}}
 else{if(!o.text.trim())throw Error('Type or draw your signature.');const font=await doc.embedFont(StandardFonts.TimesRomanItalic);for(const n of indices){const p=doc.getPage(n),size=23,w=font.widthOfTextAtSize(o.text,size);p.drawText(o.text,{...position(p,o.position,w,size),font,size,color:rgb(.08,.18,.4)});}}
 }
 if(id==='watermark'||id==='numbers'){const font=await doc.embedFont(StandardFonts.Helvetica);if(id==='watermark'&&!o.text.trim())throw Error('Enter watermark text.');for(const n of new Set(parsePages(o.pages,total))){const p=doc.getPage(n),value=id==='numbers'?String(n+1):o.text;const size=id==='numbers'?11:Math.min(36,Math.max(9,(Math.min(p.getWidth(),p.getHeight())-40)/font.widthOfTextAtSize(value,1)));const w=font.widthOfTextAtSize(value,size);p.drawText(value,{...position(p,id==='numbers'?'bottom-center':o.position,w,size),font,size,opacity:id==='numbers'?1:o.opacity,color:rgb(.23,.27,.34)});}}
 return save(doc,name+'-'+id,id==='crop'?'Crop changes the visible page box. Hidden content remains in the PDF.':id==='sign'?'Visual electronic signature only; no certificate-based digital signature.':undefined);
}
