import {PDFDocument, StandardFonts, TextRenderingMode, setTextRenderingMode, pushGraphicsState, popGraphicsState, type PDFFont, type PDFPage} from 'pdf-lib';
import {openRender,renderPage,canvasBlob} from './render';
import {zipSync,unzipSync} from 'fflate';
import type {Result} from './engine';

export const pdfMime='application/pdf';
export const baseName=(s:string)=>s.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N}._ -]+/gu,'_').slice(0,100)||'document';
export const fileBytes=async(f:File)=>new Uint8Array(await f.arrayBuffer());
export const textResult=(name:string,text:string,note?:string):Result=>({name,bytes:new TextEncoder().encode(text),mime:'text/plain;charset=utf-8',note});
export const zipResult=(name:string,files:Record<string,Uint8Array>,note?:string):Result=>({name:name+'.zip',bytes:zipSync(files,{level:1}),mime:'application/zip',note});
export async function pdfResult(doc:PDFDocument,name:string,note?:string):Promise<Result>{
 if(!doc.getPageCount())throw Error('No pages were produced.');
 return {name:name+'.pdf',bytes:await doc.save({addDefaultPage:false}),mime:pdfMime,note};
}
export type TextBox={text:string;x:number;y:number;w:number;h:number};
export type TextLine={text:string;items:TextBox[];y:number};
export async function getTextLines(doc:Awaited<ReturnType<typeof openRender>>,n:number){
 const p=await doc.getPage(n),v=p.getViewport({scale:1}),data=await p.getTextContent();
 const boxes:TextBox[]=data.items.flatMap(item=>{
  if(!('str'in item)||!item.str.trim())return [];
  const [x,y]=v.convertToViewportPoint(item.transform[4],item.transform[5]);
  return [{text:item.str,x,y,w:Math.max(1,item.width),h:Math.max(5,item.height||Math.hypot(item.transform[2],item.transform[3]))}];
 });
 const rows:TextLine[]=[];
 for(const box of boxes.sort((a,b)=>a.y-b.y||a.x-b.x)){
  let line=rows.find(r=>Math.abs(r.y-box.y)<=Math.max(3,box.h*.32));
  if(!line){line={text:'',items:[],y:box.y};rows.push(line)}line.items.push(box);
 }
 for(const line of rows){line.items.sort((a,b)=>a.x-b.x);line.text=line.items.map(b=>b.text).join(' ').trim()}
 p.cleanup();
 return {rows,width:v.width,height:v.height};
}
export async function rasterPage(doc:PDFDocument,canvas:HTMLCanvasElement,width:number,height:number){
 const image=await doc.embedPng(new Uint8Array(await (await canvasBlob(canvas)).arrayBuffer()));
 const page=doc.addPage([width,height]);page.drawImage(image,{x:0,y:0,width,height});return page;
}
export function invisibleText(page:PDFPage,font:PDFFont,text:string,x:number,y:number,w:number,h:number){
 if(!text.trim()||w<=0||h<=0)return;
 try{
  const normalized=text.replace(/[\r\n]/g,' ');const natural=font.widthOfTextAtSize(normalized,1);
  if(!natural)return;
  const size=Math.min(h,Math.max(1,w/natural));
  page.pushOperators(pushGraphicsState(),setTextRenderingMode(TextRenderingMode.Invisible));
  page.drawText(normalized,{x,y,size,font});
  page.pushOperators(popGraphicsState());
 }catch{/* unsupported glyphs are retained visually, not substituted */}
}
export async function copyRenderedPage(out:PDFDocument,doc:Awaited<ReturnType<typeof openRender>>,n:number,scale=2){
 const {canvas,width,height}=await renderPage(doc,n,scale,3000);
 const p=await rasterPage(out,canvas,width,height);canvas.width=canvas.height=1;return p;
}
export async function standardFont(doc:PDFDocument){return doc.embedFont(StandardFonts.Helvetica)}
// Limit expanded Office content before allocating it. External relationships are never loaded.
export function readOfficeZip(bytes:Uint8Array){
 let total=0,entries=0;return unzipSync(bytes,{filter(f){
  entries++; if(entries>6000||f.originalSize>80*1024*1024||(total+=f.originalSize)>300*1024*1024)throw Error('The expanded Office file exceeds browser safety limits.');
  return !f.name.endsWith('/')&&!f.name.split('/').includes('..');
 }});
}
export const xml=(files:Record<string,Uint8Array>,path:string)=>{
 const bytes=files[path];if(!bytes)throw Error('Missing Office document component: '+path);
 const source=new TextDecoder().decode(bytes);if(/<!DOCTYPE|<!ENTITY/i.test(source))throw Error('Unsupported XML document type.');
 const doc=new DOMParser().parseFromString(source,'application/xml');if(doc.querySelector('parsererror'))throw Error('Invalid Office document XML.');return doc;
};
export const elements=(e:Document|Element,name:string)=>Array.from(e.getElementsByTagNameNS('*',name));
export const children=(e:Element,name?:string)=>Array.from(e.children).filter(c=>!name||c.localName===name);
export const attr=(e:Element|null|undefined,name:string)=>e?Array.from(e.attributes).find(a=>a.localName===name)?.value||'':'';
export function relationshipMap(files:Record<string,Uint8Array>,path:string){
 const slash=path.lastIndexOf('/'),base=path.slice(0,slash+1),rel=base+'_rels/'+path.slice(slash+1)+'.rels',result:Record<string,string>={};
 if(!files[rel])return result;
 for(const e of elements(xml(files,rel),'Relationship')){
  if(attr(e,'TargetMode').toLowerCase()==='external')continue;
  const t=attr(e,'Target');if(!t||/^\w+:|^\/\//.test(t))continue;
  const parts:string[]=[];for(const p of (t.startsWith('/')?t.slice(1):base+t).split('/')){if(p==='..')parts.pop();else if(p&&p!=='.')parts.push(p)}
  result[attr(e,'Id')]=parts.join('/');
 }return result;
}
export async function bitmapFrom(bytes:Uint8Array,path:string){
 const format=path.split('.').pop()?.toLowerCase();if(!['png','jpg','jpeg','webp','gif','bmp'].includes(format||''))return null;
 const blob=new Blob([bytes.slice().buffer],{type:'image/'+(format==='jpg'?'jpeg':format)});
 try{return await createImageBitmap(blob)}catch{return null}
}
