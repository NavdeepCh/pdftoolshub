import {PDFDocument} from 'pdf-lib';
import {openRender,renderPage} from './render';
import {baseName,pdfResult,rasterPage,invisibleText,standardFont} from './document-utils';
import type {Result} from './engine';

export async function recognizePdf(file:File,progress:(s:string)=>void):Promise<Result>{
 const {createWorker}=await import('tesseract.js');
 const root=new URL('./ocr/',location.href);
 progress('Loading the local English OCR engine…');
 const worker=await createWorker('eng',1,{workerPath:new URL('worker.min.js',root).href,corePath:new URL('core/',root).href,langPath:new URL('lang/',root).href,workerBlobURL:false,cacheMethod:'none',logger:m=>{if(m.status==='recognizing text')progress('Recognizing text · '+Math.round(m.progress*100)+'%')}});
 const source=await openRender(file),out=await PDFDocument.create(),font=await standardFont(out);let words=0;
 try{
  for(let i=1;i<=source.numPages;i++){
   progress('OCR page '+i+' of '+source.numPages+'…');
   const {canvas,width,height}=await renderPage(source,i,2.5,3000),page=await rasterPage(out,canvas,width,height);
   const {data}=await worker.recognize(canvas,{}, {text:true,tsv:true});const sx=width/canvas.width,sy=height/canvas.height;
   const lines=new Map<string,{text:string;x:number;y:number;right:number;bottom:number}>();
   for(const row of (data.tsv||'').split('\n').slice(1)){
    const c=row.split('\t');if(c[0]!=='5'||c.length<12||!c.slice(11).join('\t').trim())continue;
    const [x,y,w,h]=c.slice(6,10).map(Number),text=c.slice(11).join(' ');if(![x,y,w,h].every(Number.isFinite))continue;
    const key=c.slice(1,5).join(':');const old=lines.get(key);
    if(old){old.text+=' '+text;old.x=Math.min(old.x,x);old.y=Math.min(old.y,y);old.right=Math.max(old.right,x+w);old.bottom=Math.max(old.bottom,y+h);}
    else lines.set(key,{text,x,y,right:x+w,bottom:y+h});words++;
   }
   for(const l of lines.values())invisibleText(page,font,l.text,l.x*sx,height-l.bottom*sy,(l.right-l.x)*sx,(l.bottom-l.y)*sy);
   canvas.width=canvas.height=1;
  }
  return pdfResult(out,baseName(file.name)+'-searchable',words?'English OCR produced a searchable text layer over the rendered pages. Recognition accuracy depends on scan quality. Original interactive forms and links are flattened.':'No text was recognized. The output preserves the visual pages; try a clearer English scan.');
 }finally{await worker.terminate();await source.destroy()}
}
