import {PDFDocument,rgb,StandardFonts} from 'pdf-lib';
import {openRender,renderPage} from './render';
import {baseName,fileBytes,pdfResult,readOfficeZip,xml,elements,children,attr,relationshipMap,bitmapFrom,getTextLines,rasterPage,invisibleText,standardFont} from './document-utils';
import type {Result} from './engine';
type Progress=(s:string)=>void;
const mime={docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation'};
const asBytes=(v:ArrayBuffer|Uint8Array)=>v instanceof Uint8Array?v:new Uint8Array(v);

export async function pdfToWord(file:File,progress:Progress):Promise<Result>{
 const {Document,Packer,Paragraph,TextRun,ImageRun,PageBreak}=await import('docx');
 const source=await openRender(file),paras:InstanceType<typeof Paragraph>[]=[];
 try{for(let n=1;n<=source.numPages;n++){
  progress('Reconstructing Word page '+n+' of '+source.numPages+'…');
  const {rows,width,height}=await getTextLines(source,n);
  if(n>1)paras.push(new Paragraph({children:[new PageBreak()]}));
  if(rows.length)for(const row of rows){const sz=Math.max(16,Math.min(64,Math.round(Math.max(...row.items.map(b=>b.h))*2)));paras.push(new Paragraph({spacing:{after:75},children:[new TextRun({text:row.text,size:sz})]}))}
  else {const {canvas}=await renderPage(source,n,1.5,1600);const data=new Uint8Array(await (await new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error('Image encoding failed')),'image/png'))).arrayBuffer());const w=Math.min(590,width),h=height*w/width;paras.push(new Paragraph({children:[new ImageRun({type:'png',data,transformation:{width:w,height:Math.min(h,800)}})]}));canvas.width=canvas.height=1;}
 }
 const doc=new Document({sections:[{children:paras}]});const output=await Packer.toBlob(doc);
 return {name:baseName(file.name)+'.docx',bytes:new Uint8Array(await output.arrayBuffer()),mime:mime.docx,note:'Editable text is reconstructed in reading order. Scanned pages are images. Mixed-page graphics, original layout, fonts and tables may not be preserved.'};
 }finally{await source.destroy()}
}

export async function pdfToExcel(file:File,progress:Progress):Promise<Result>{
 const Excel=await import('exceljs');const book=new Excel.Workbook(),source=await openRender(file);
 try{let cells=0;for(let n=1;n<=source.numPages;n++){
  progress('Extracting table rows from page '+n+'…');const {rows}=await getTextLines(source,n),ws=book.addWorksheet('Page '+n);
  // Group close text runs into a cell, then align columns by their starting positions.
  const groups=rows.map(row=>{const out:{text:string;x:number;right:number}[]=[];for(const b of row.items){
   const last=out.at(-1);if(last&&b.x-last.right<Math.max(10,b.h*.7)){last.text+=' '+b.text;last.right=b.x+b.w}else out.push({text:b.text,x:b.x,right:b.x+b.w});
  }return out});
  const starts:number[]=[];for(const line of groups)for(const c of line){if(!starts.some(x=>Math.abs(x-c.x)<14))starts.push(c.x)}starts.sort((a,b)=>a-b);
  if(starts.length>200)throw Error('Too many distinct columns. Try extracting selected pages first.');
  for(const line of groups){const row=ws.addRow([]);for(const c of line){const distances=starts.map(x=>Math.abs(x-c.x));const col=distances.indexOf(Math.min(...distances))+1;const cell=row.getCell(col);const candidate=/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(c.text)&&c.text.replace(/[^0-9]/g,'').length<=15?Number(c.text):c.text;cell.value=cell.value!==null&&cell.value!==undefined?String(cell.value)+' '+c.text:candidate;cells++;}}
  ws.columns=starts.map(()=>({width:22}));if(!groups.length)ws.addRow(['No selectable text on this page. Run OCR first.']);
 }
 if(!cells)throw Error('No selectable text found. Run OCR PDF first.');
 return {name:baseName(file.name)+'.xlsx',bytes:asBytes(await book.xlsx.writeBuffer() as unknown as ArrayBuffer),mime:mime.xlsx,note:'Column alignment is inferred from text positions. Review merged cells, tables and numeric formats.'};
 }finally{await source.destroy()}
}

export async function pdfToPpt(file:File,progress:Progress):Promise<Result>{
 const {default:PptxGenJS}=await import('pptxgenjs');const ppt=new PptxGenJS(),source=await openRender(file);
 try{const first=await source.getPage(1),v=first.getViewport({scale:1}),w=10,h=10*v.height/v.width;ppt.defineLayout({name:'PDF',width:w,height:h});ppt.layout='PDF';
 for(let n=1;n<=source.numPages;n++){progress('Rendering slide '+n+'…');const {canvas,width,height}=await renderPage(source,n,1.8,2200);const s=ppt.addSlide();const ratio=Math.min(w/width,h/height),sw=width*ratio,sh=height*ratio;s.addImage({data:canvas.toDataURL('image/png'),x:(w-sw)/2,y:(h-sh)/2,w:sw,h:sh});canvas.width=canvas.height=1;}
 return {name:baseName(file.name)+'.pptx',bytes:asBytes(await ppt.write({outputType:'arraybuffer'}) as ArrayBuffer),mime:mime.pptx,note:'One high-resolution visual page per slide. Slide contents are images rather than editable shapes.'};
 }finally{await source.destroy()}
}

class OfficePages{
 readonly docPromise=PDFDocument.create();readonly width=595;readonly height=842;
 canvas!:HTMLCanvasElement;ctx!:CanvasRenderingContext2D;y=42;lines:{text:string;x:number;y:number;w:number;h:number}[]=[];
 constructor(){this.reset()}
 reset(){this.canvas=document.createElement('canvas');this.canvas.width=this.width*2;this.canvas.height=this.height*2;this.ctx=this.canvas.getContext('2d')!;this.ctx.scale(2,2);this.ctx.fillStyle='#fff';this.ctx.fillRect(0,0,this.width,this.height);this.y=42;this.lines=[]}
 async flush(){const doc=await this.docPromise,p=await rasterPage(doc,this.canvas,this.width,this.height),font=await standardFont(doc);for(const l of this.lines)invisibleText(p,font,l.text,l.x,this.height-l.y,l.w,l.h);this.canvas.width=this.canvas.height=1;this.reset()}
 async room(h:number){if(this.y+h>this.height-36)await this.flush()}
 async paragraph(text:string,size=11,bold=false,align='left',color='#222'){
  const ctx=this.ctx;let line='';const words=text.replace(/\t/g,'    ').split(/\s+/);const max=this.width-84;
  const draw=async(line:string)=>{await this.room(size*1.5);const c=this.ctx;c.font=(bold?'bold ':'')+size+'px Arial,sans-serif';c.fillStyle=color;const w=c.measureText(line).width,x=align==='center'?(this.width-w)/2:align==='right'?this.width-42-w:42;c.fillText(line,x,this.y+size);this.lines.push({text:line,x,y:this.y+size,w,h:size});this.y+=size*1.42};
  ctx.font=(bold?'bold ':'')+size+'px Arial,sans-serif';
  for(const word of words){if(line&&ctx.measureText(line+' '+word).width>max){await draw(line);line=word}else line+=(line?' ':'')+word}
  await draw(line);this.y+=4;
 }
 async picture(bitmap:ImageBitmap){const scale=Math.min((this.width-84)/bitmap.width,360/bitmap.height,1),w=bitmap.width*scale,h=bitmap.height*scale;await this.room(h+12);this.ctx.drawImage(bitmap,42,this.y,w,h);this.y+=h+10;bitmap.close()}
 async finish(name:string,note:string){if(this.y>42||!(await this.docPromise).getPageCount())await this.flush();return pdfResult(await this.docPromise,name,note)}
}
function safeColor(s:string,fallback='#222222'){return /^[0-9a-f]{6}$/i.test(s)?'#'+s:fallback}
export async function wordToPdf(file:File,progress:Progress):Promise<Result>{
 const files=readOfficeZip(await fileBytes(file)),path='word/document.xml',doc=xml(files,path),rel=relationshipMap(files,path),book=new OfficePages();
 const body=elements(doc,'body')[0];if(!body)throw Error('Not a supported DOCX document.');
 let n=0;const parsePara=async(p:Element)=>{
  const props=children(p,'pPr')[0],style=attr(elements(props||p,'pStyle')[0],'val'),runs=elements(p,'r'),txt=elements(p,'t').map(t=>t.textContent||'').join('');
  const sized=elements(p,'sz').map(e=>Number(attr(e,'val'))/2).find(v=>v>=6&&v<=48);const size=sized||(/^heading/i.test(style)?18:11);const bold=/^heading/i.test(style)||runs.some(r=>elements(r,'b').some(b=>attr(b,'val')!=='0'));
  if(elements(p,'br').some(e=>attr(e,'type')==='page')&&book.y>42)await book.flush();
  if(txt.trim())await book.paragraph(txt,size,bold,attr(elements(props||p,'jc')[0],'val'),safeColor(attr(elements(p,'color')[0],'val')));
  for(const blip of elements(p,'blip')){const target=rel[attr(blip,'embed')];if(target&&files[target]){const bm=await bitmapFrom(files[target],target);if(bm)await book.picture(bm)}}
  if(!txt.trim()&&!elements(p,'blip').length)book.y+=7;
 };
 for(const e of children(body)){progress('Rendering Word content '+(++n)+'…');if(e.localName==='p')await parsePara(e);if(e.localName==='tbl'){for(const row of children(e,'tr')){const cells=children(row,'tc').map(c=>elements(c,'t').map(t=>t.textContent||'').join(' '));await book.paragraph(cells.join('  |  '),10);}}}
 return book.finish(baseName(file.name),'Local DOCX conversion preserves readable text, basic formatting and embedded raster images. Complex Word layouts, tables, headers and pagination may differ.');
}

export async function excelToPdf(file:File,progress:Progress):Promise<Result>{
 // Validate expanded ZIP size before invoking the spreadsheet parser.
 const bytes=await fileBytes(file);readOfficeZip(bytes);
 const Excel=await import('exceljs'),wb=new Excel.Workbook();await wb.xlsx.load(bytes.buffer as ArrayBuffer);
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);
 for(const ws of wb.worksheets){
  if(ws.rowCount>20000||ws.columnCount>250)throw Error('Spreadsheet exceeds the browser limit (20,000 rows or 250 columns).');
  const cols=Math.max(1,ws.columnCount),rows=Math.max(1,ws.rowCount);
  const per=7,rowsPer=32;
  for(let c=1;c<=cols;c+=per)for(let r=1;r<=rows;r+=rowsPer){
   progress('Rendering '+ws.name+' · rows '+r+'–'+Math.min(rows,r+rowsPer-1)+'…');
   const canvas=document.createElement('canvas');canvas.width=1684;canvas.height=1190;const ctx=canvas.getContext('2d')!;ctx.scale(2,2);ctx.fillStyle='white';ctx.fillRect(0,0,842,595);ctx.font='bold 14px Arial';ctx.fillStyle='#222';ctx.fillText(ws.name+' · rows '+r+'–'+Math.min(rows,r+rowsPer-1),24,27);
   const colCount=Math.min(per,cols-c+1),cw=794/colCount,rh=16;const textLines:{text:string;x:number;y:number;w:number}[]=[];
   for(let i=r;i<=Math.min(rows,r+rowsPer-1);i++)for(let j=c;j<c+colCount;j++){
    const x=24+(j-c)*cw,y=40+(i-r)*rh,cell=ws.getCell(i,j);ctx.fillStyle=i===r?'#f3f0eb':'#fff';ctx.fillRect(x,y,cw,rh);ctx.strokeStyle='#ccc';ctx.lineWidth=.5;ctx.strokeRect(x,y,cw,rh);ctx.save();ctx.beginPath();ctx.rect(x+2,y+1,cw-4,rh-2);ctx.clip();ctx.font='10px Arial';ctx.fillStyle='#222';const s=cell.text||'';ctx.fillText(s,x+3,y+11);ctx.restore();textLines.push({text:s,x:x+3,y:y+11,w:Math.min(cw-6,ctx.measureText(s).width)});
   }
   const page=await rasterPage(pdf,canvas,842,595);for(const t of textLines)invisibleText(page,font,t.text,t.x,595-t.y,t.w,10);canvas.width=canvas.height=1;
  }
 }
 if(!pdf.getPageCount())pdf.addPage([842,595]);return pdfResult(pdf,baseName(file.name),'Worksheets are paginated into readable grids. Cached/displayed cell values are used. Long cells may be clipped; charts, formulas, advanced styles and print settings may differ.');
}

export async function pptToPdf(file:File,progress:Progress):Promise<Result>{
 const files=readOfficeZip(await fileBytes(file)),pres='ppt/presentation.xml',doc=xml(files,pres),rels=relationshipMap(files,pres),size=elements(doc,'sldSz')[0],cx=Number(attr(size,'cx'))||9144000,cy=Number(attr(size,'cy'))||5143500;
 const w=720,h=w*cy/cx;if(!Number.isFinite(h)||h<100||h>1400)throw Error('Unsupported slide dimensions.');
 const ids=elements(doc,'sldId'),pdf=await PDFDocument.create(),font=await standardFont(pdf);
 for(let i=0;i<ids.length;i++){
  const path=rels[attr(ids[i],'id')]||rels[Array.from(ids[i].attributes).find(a=>a.prefix==='r'&&a.localName==='id')?.value||''];if(!path)throw Error('Missing presentation slide relationship.');
  const slide=xml(files,path),sr=relationshipMap(files,path),canvas=document.createElement('canvas');canvas.width=Math.round(w*2);canvas.height=Math.round(h*2);const ctx=canvas.getContext('2d')!;ctx.scale(2,2);
  ctx.fillStyle=safeColor(attr(elements(elements(slide,'bg')[0]||slide,'srgbClr')[0],'val'),'#ffffff');ctx.fillRect(0,0,w,h);
  const layoutPath=Object.values(sr).find(v=>/slideLayouts\/slideLayout[^/]*\.xml$/.test(v)),layout=layoutPath&&files[layoutPath]?xml(files,layoutPath):undefined;
  const layoutRels=layoutPath?relationshipMap(files,layoutPath):{},masterPath=Object.values(layoutRels).find(v=>/slideMasters\/slideMaster[^/]*\.xml$/.test(v)),master=masterPath&&files[masterPath]?xml(files,masterPath):undefined;
  const tree=elements(slide,'spTree')[0],lines:{text:string;x:number;y:number;w:number;h:number}[]=[];
  progress('Rendering slide '+(i+1)+' of '+ids.length+'…');
  if(tree)for(const el of children(tree)){
   if(!['sp','pic','cxnSp'].includes(el.localName))continue;
   const ph=elements(el,'ph')[0];let inherited:Element|undefined;
   if(ph){const idx=attr(ph,'idx'),kind=attr(ph,'type')||'body';for(const parent of [layout,master]){if(!parent)continue;inherited=elements(parent,'sp').find(shape=>{const other=elements(shape,'ph')[0];return !!other&&(idx?attr(other,'idx')===idx:(attr(other,'type')||'body')===kind)&&!!elements(shape,'xfrm')[0]});if(inherited)break;}}
   const xfrm=elements(el,'xfrm')[0]||(inherited&&elements(inherited,'xfrm')[0]),off=xfrm&&children(xfrm,'off')[0],ext=xfrm&&children(xfrm,'ext')[0],x=Number(attr(off,'x'))*w/cx,y=Number(attr(off,'y'))*h/cy,sw=Number(attr(ext,'cx'))*w/cx,sh=Number(attr(ext,'cy'))*h/cy;
   if(![x,y,sw,sh].every(Number.isFinite)||sw<=0||sh<=0)continue;
   if(el.localName==='pic'){const target=sr[attr(elements(el,'blip')[0],'embed')];if(target&&files[target]){const bm=await bitmapFrom(files[target],target);if(bm){ctx.drawImage(bm,x,y,sw,sh);bm.close()}}continue;}
   const props=children(el,'spPr')[0];const fill=props&&children(props,'solidFill')[0];if(fill){ctx.fillStyle=safeColor(attr(elements(fill,'srgbClr')[0],'val'),'#eeeeee');const geom=attr(elements(props,'prstGeom')[0],'prst');if(geom==='ellipse'){ctx.beginPath();ctx.ellipse(x+sw/2,y+sh/2,sw/2,sh/2,0,0,2*Math.PI);ctx.fill()}else ctx.fillRect(x,y,sw,sh)}
   const paragraphs=elements(el,'p');let yy=y+5;
   for(const p of paragraphs){const value=elements(p,'t').map(t=>t.textContent||'').join('');if(!value)continue;const rp=elements(p,'rPr')[0],fs=Math.max(8,Math.min(60,Number(attr(rp,'sz'))/100||Number(attr(inherited&&elements(inherited,'defRPr')[0],'sz'))/100||((attr(ph,'type')==='title'||attr(ph,'type')==='ctrTitle')?32:20))),color=safeColor(attr(rp&&elements(rp,'srgbClr')[0],'val'));ctx.font=(attr(rp,'b')==='1'?'bold ':'')+fs+'px Arial';ctx.fillStyle=color;let line='';
    const write=(t:string)=>{if(yy+fs>y+sh+3)return;const tw=ctx.measureText(t).width,align=attr(elements(p,'pPr')[0],'algn'),xx=align==='ctr'?x+(sw-tw)/2:align==='r'?x+sw-tw-5:x+5;ctx.fillText(t,xx,yy+fs,Math.max(1,sw-10));lines.push({text:t,x:xx,y:yy+fs,w:Math.min(tw,sw-10),h:fs});yy+=fs*1.2;};
    for(const word of value.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>sw-10){write(line);line=word}else line+=(line?' ':'')+word}write(line);
   }
  }
  const page=await rasterPage(pdf,canvas,w,h);for(const l of lines)invisibleText(page,font,l.text,l.x,h-l.y,l.w,l.h);canvas.width=canvas.height=1;
 }
 return pdfResult(pdf,baseName(file.name),'Basic text, shapes and embedded images are rendered locally. Slide masters, charts, animations, grouped shapes and complex formatting may differ.');
}
