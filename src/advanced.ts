import {PDFDocument, PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup, PDFOptionList, PDFSignature, rgb,degrees, StandardFonts, type PDFPage} from 'pdf-lib';
import {openRender,renderPage,canvasBlob} from './render';
import {OPS,ImageKind} from 'pdfjs-dist';
import {baseName,fileBytes,pdfResult,zipResult,textResult,getTextLines,rasterPage,standardFont,invisibleText} from './document-utils';
import {parsePages,type ToolId} from './tools';
import type {Options,Result} from './engine';

type Progress=(s:string)=>void;
export type FormField={name:string;type:'text'|'checkbox'|'select';value:string;options?:string[]};
export async function inspectForms(file:File):Promise<FormField[]>{
 const doc=await PDFDocument.load(await fileBytes(file),{updateMetadata:false});
 return doc.getForm().getFields().flatMap((f):FormField[]=>{
  const name=f.getName();if(f.isReadOnly())return [];
  if(f instanceof PDFTextField)return [{name,type:'text',value:f.getText()||''}];
  if(f instanceof PDFCheckBox)return [{name,type:'checkbox',value:f.isChecked()?'true':'false'}];
  if(f instanceof PDFDropdown||f instanceof PDFOptionList)return [{name,type:'select',value:f.getSelected()[0]||'',options:f.getOptions()}];
  if(f instanceof PDFRadioGroup)return [{name,type:'select',value:f.getSelected()||'',options:f.getOptions()}];
  return [];
 });
}
export async function fillForms(file:File,o:Options):Promise<Result>{
 const doc=await PDFDocument.load(await fileBytes(file),{updateMetadata:false}),form=doc.getForm();let edited=0;
 for(const f of form.getFields()){
  const name=f.getName();if(f.isReadOnly()||!Object.hasOwn(o.formValues,name))continue;
  const value=o.formValues[name];
  if(f instanceof PDFTextField)f.setText(value);
  else if(f instanceof PDFCheckBox)value==='true'?f.check():f.uncheck();
  else if(f instanceof PDFDropdown||f instanceof PDFOptionList){if(value)f.select(value);else f.clear()}
  else if(f instanceof PDFRadioGroup){if(value)f.select(value);else f.clear()}
  else continue;
  edited++;
 }
 if(!edited)throw Error('No supported writable form fields were found or changed.');
 form.updateFieldAppearances();if(o.flatten)form.flatten();
 return pdfResult(doc,baseName(file.name)+'-filled',o.flatten?'Form values saved and flattened into the PDF.':'Form values saved. Interactive fields remain editable.');
}

function rect(o:Options){
 const [x,y,w,h]=[o.regionX,o.regionY,o.regionW,o.regionH];
 if(![x,y,w,h].every(Number.isFinite)||x<0||y<0||w<=0||h<=0||x+w>100.0001||y+h>100.0001)throw Error('Region must have positive size and fit inside the page (0–100%).');
 return {x:x/100,y:y/100,w:w/100,h:h/100};
}
function pdfPlacement(page:PDFPage,r:ReturnType<typeof rect>){
 const box=page.getCropBox(),rot=((page.getRotation().angle%360)+360)%360,sw=rot===90||rot===270?box.height:box.width,sh=rot===90||rot===270?box.width:box.height;
 const u=sw*r.x,v=sh*(1-r.y-r.h),w=sw*r.w,h=sh*r.h;
 const [x,y]=rot===90?[box.width-v,u]:rot===180?[box.width-u,box.height-v]:rot===270?[v,box.height-u]:[u,v];
 return {x:x+box.x,y:y+box.y,width:w,height:h,rotate:degrees(rot)};
}
export async function annotate(file:File,o:Options):Promise<Result>{
 const doc=await PDFDocument.load(await fileBytes(file),{updateMetadata:false}),font=await doc.embedFont(StandardFonts.Helvetica),r=rect(o);
 for(const i of new Set(parsePages(o.pages,doc.getPageCount()))){
  const p=doc.getPage(i),pos=pdfPlacement(p,r);
  if(o.mode==='draw'){
   if(!o.signature)throw Error('Draw your annotation before applying.');
   const png=await doc.embedPng(new Uint8Array(await (await fetch(o.signature)).arrayBuffer()));p.drawImage(png,pos);
  }else if(o.mode==='comment'){
   if(!o.text.trim())throw Error('Enter your comment.');
   const size=Math.min(12,Math.max(5,(pos.width-6)/font.widthOfTextAtSize(o.text,1)),pos.height*.75);
   p.drawRectangle({...pos,color:rgb(1,.95,.65),opacity:.95});
   p.drawText(o.text,{x:pos.x,y:pos.y,size,font,rotate:pos.rotate,color:rgb(.16,.13,.08),maxWidth:pos.width,lineHeight:size*1.1});
  }else p.drawRectangle({...pos,color:rgb(1,.83,.12),opacity:o.opacity});
 }
 return pdfResult(doc,baseName(file.name)+'-annotated','Annotations are flattened visual overlays. Existing selectable text is preserved.');
}
export async function redact(file:File,o:Options,progress:Progress):Promise<Result>{
 const source=await openRender(file),out=await PDFDocument.create(),r=rect(o),picks=new Set(parsePages(o.pages,source.numPages));
 // Intentionally rebuild every page from pixels. No original PDF object, text layer, attachments, metadata, or hidden content is copied.
 try{for(let i=1;i<=source.numPages;i++){
  progress('Sanitizing page '+i+' of '+source.numPages+'…');const {canvas,width,height}=await renderPage(source,i,2.5,3200);
  if(picks.has(i-1)){const ctx=canvas.getContext('2d')!;ctx.fillStyle='#000';const x=Math.floor(r.x*canvas.width),y=Math.floor(r.y*canvas.height),endX=Math.ceil((r.x+r.w)*canvas.width),endY=Math.ceil((r.y+r.h)*canvas.height);ctx.fillRect(x,y,endX-x,endY-y);}
  await rasterPage(out,canvas,width,height);canvas.width=canvas.height=1;
 }return pdfResult(out,baseName(file.name)+'-redacted','Redacted pixels are permanently replaced, and the document is rebuilt without original text or hidden objects. All pages are flattened; inspect the output to ensure the entire sensitive area is covered.');
 }finally{await source.destroy()}
}
export async function editText(file:File,o:Options,progress:Progress):Promise<Result>{
 if(!o.find.trim())throw Error('Enter the existing text to replace.');
 if(o.find.length>500||o.text.length>500)throw Error('Search and replacement must be at most 500 characters.');
 const source=await openRender(file),original=await PDFDocument.load(await fileBytes(file),{updateMetadata:false}),out=await PDFDocument.create(),font=await standardFont(out),picks=new Set(parsePages(o.pages,source.numPages));let changes=0;
 try{
 for(let n=1;n<=source.numPages;n++){
  progress('Searching page '+n+' of '+source.numPages+'…');let matches:{x:number;y:number;w:number;h:number;replacement:string}[]=[];
  if(picks.has(n-1)){
   const {rows}=await getTextLines(source,n);
   for(const row of rows)for(const b of row.items){
    let start=0;while(start<b.text.length){const at=b.text.indexOf(o.find,start);if(at<0)break;const x=b.x+b.w*at/b.text.length,w=b.w*o.find.length/b.text.length;
     matches.push({x,y:b.y-b.h,w,h:b.h*1.15,replacement:o.text});start=at+o.find.length;
    }
   }
  }
  if(!matches.length){out.addPage((await out.copyPages(original,[n-1]))[0]);continue}
  const {canvas,width,height}=await renderPage(source,n,2.5,3200),ctx=canvas.getContext('2d')!,sx=canvas.width/width,sy=canvas.height/height;
  for(const m of matches){
   const px=m.x*sx,py=m.y*sy,pw=m.w*sx,ph=m.h*sy;
   const coordX=Math.max(0,Math.min(canvas.width-1,Math.floor(px-2))),coordY=Math.max(0,Math.min(canvas.height-1,Math.floor(py-2))),bg=ctx.getImageData(coordX,coordY,1,1).data;
   ctx.fillStyle='rgb('+bg[0]+','+bg[1]+','+bg[2]+')';ctx.fillRect(Math.max(0,px-1),Math.max(0,py-1),pw+2,ph+2);
   if(m.replacement){ctx.fillStyle='#111';ctx.font=Math.max(6,ph*.81)+'px Arial';ctx.fillText(m.replacement,px,py+ph*.88,pw);}
   changes++;
  }
  const page=await rasterPage(out,canvas,width,height);
  for(const m of matches)invisibleText(page,font,m.replacement,m.x,height-m.y-m.h,m.w,m.h*.85);
  canvas.width=canvas.height=1;
 }
 if(!changes)throw Error('No exact text match found in the selected pages. Scans require OCR; text split across PDF runs may need smaller search terms.');
 return pdfResult(out,baseName(file.name)+'-edited',changes+' replacement(s). Changed pages are flattened and replacement text is searchable when the font supports it. Other pages remain intact. Review font, alignment and background.');
 }finally{await source.destroy()}
}
export async function comparePdfs(files:File[],progress:Progress):Promise<Result>{
 if(files.length!==2)throw Error('Choose exactly two PDFs to compare.');
 const a=await openRender(files[0]);let b:Awaited<ReturnType<typeof openRender>>|undefined;
 try{b=await openRender(files[1]);const report=['PDF comparison','A: '+files[0].name+' ('+a.numPages+' pages)','B: '+files[1].name+' ('+b.numPages+' pages)','Visual comparison at reduced resolution; selectable text compared line by line.',''];let different=0;
  for(let i=1;i<=Math.max(a.numPages,b.numPages);i++){
   progress('Comparing page '+i+'…');if(i>a.numPages||i>b.numPages){different++;report.push('Page '+i+': '+(i>a.numPages?'added in B':'removed from B'),'');continue}
   const [ta,tb]=await Promise.all([getTextLines(a,i),getTextLines(b,i)]);const [pa,pb]=await Promise.all([renderPage(a,i,.65,900),renderPage(b,i,.65,900)]);
   const ca=pa.canvas,cb=pb.canvas,da=ca.getContext('2d')!.getImageData(0,0,ca.width,ca.height).data,db=cb.getContext('2d')!.getImageData(0,0,cb.width,cb.height).data;
   let pixels=0;const dimensionChanged=ca.width!==cb.width||ca.height!==cb.height||Math.abs(ta.width-tb.width)>.01||Math.abs(ta.height-tb.height)>.01;
   if(!dimensionChanged)for(let j=0;j<da.length;j+=4)if(Math.max(Math.abs(da[j]-db[j]),Math.abs(da[j+1]-db[j+1]),Math.abs(da[j+2]-db[j+2]))>12)pixels++;
   const va=ta.rows.map(x=>x.text),vb=tb.rows.map(x=>x.text),textChanged=va.join('\n')!==vb.join('\n'),percent=dimensionChanged?100:100*pixels/(da.length/4);
   if(dimensionChanged||pixels||textChanged){different++;report.push('Page '+i+': CHANGED',dimensionChanged?'Dimensions differ.':'Visual difference: '+percent.toFixed(3)+'% of sampled pixels.');if(textChanged){for(let j=0;j<Math.max(va.length,vb.length);j++)if(va[j]!==vb[j]){if(va[j])report.push('- '+va[j]);if(vb[j])report.push('+ '+vb[j]);}}report.push('')}
   else report.push('Page '+i+': no sampled visual or text difference.','');
   ca.width=ca.height=cb.width=cb.height=1;
  }
  return textResult('pdf-comparison.txt',report.join('\n'),different+' page(s) with differences. Download the detailed comparison. Small changes may be missed by the sampled visual test.');
 }finally{await a.destroy();await b?.destroy()}
}
function imageCanvas(img:any):HTMLCanvasElement|null{
 if(!img||!img.width||!img.height||img.width*img.height>40_000_000)return null;
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const ctx=c.getContext('2d')!;
 if(img.bitmap){ctx.drawImage(img.bitmap,0,0);return c}
 const d=img.data;if(!d)return null;
 const out=ctx.createImageData(c.width,c.height),rgba=out.data,kind=img.kind;const rowBytes=Math.ceil(c.width/8);
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const k=y*c.width+x,j=k*4;
  if(kind===ImageKind.RGBA_32BPP){rgba[j]=d[j];rgba[j+1]=d[j+1];rgba[j+2]=d[j+2];rgba[j+3]=d[j+3]}
  else if(kind===ImageKind.RGB_24BPP){rgba[j]=d[k*3];rgba[j+1]=d[k*3+1];rgba[j+2]=d[k*3+2];rgba[j+3]=255}
  else if(kind===ImageKind.GRAYSCALE_1BPP){const v=d[y*rowBytes+(x>>3)]&(128>>(x&7))?255:0;rgba[j]=rgba[j+1]=rgba[j+2]=v;rgba[j+3]=255}
  else return null;
 }ctx.putImageData(out,0,0);return c;
}
export async function extractImages(file:File,progress:Progress):Promise<Result>{
 const doc=await openRender(file),results:Record<string,Uint8Array>={};let count=0,total=0;
 try{for(let n=1;n<=doc.numPages;n++){progress('Inspecting embedded images on page '+n+'…');const p=await doc.getPage(n),ops=await p.getOperatorList(),seen=new Set<string>();
  for(let i=0;i<ops.fnArray.length;i++){
   let img:any;const args=ops.argsArray[i];
   if(ops.fnArray[i]===OPS.paintImageXObject||ops.fnArray[i]===OPS.paintImageXObjectRepeat){const key=args[0] as string;if(seen.has(key))continue;seen.add(key);const manager=key.startsWith('g_')?p.commonObjs:p.objs;img=await new Promise<any>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Image decode timed out.')),10000);manager.get(key,(value:any)=>{clearTimeout(timer);resolve(value)})})}
   else if(ops.fnArray[i]===OPS.paintInlineImageXObject)img=args[0];else continue;
   const c=imageCanvas(img);if(!c)continue;
   const bytes=new Uint8Array(await (await canvasBlob(c)).arrayBuffer());c.width=c.height=1;total+=bytes.length;if(total>200*1024*1024)throw Error('Extracted image data exceeds 200 MB.');results['page-'+n+'-image-'+(++count)+'.png']=bytes;
  }p.cleanup();
 }
 if(!count)throw Error('No supported embedded bitmap images were found. Vector drawings are not embedded raster images.');
 return zipResult(baseName(file.name)+'-images',results,count+' embedded raster image(s) extracted as PNG. Vector artwork and unsupported masks are not included.');
 }finally{await doc.destroy()}
}
export async function batch(files:File[],o:Options,progress:Progress):Promise<Result>{
 const allowed=['compress','rotate','extract','text','pdfjpg','pdfpng','split','crop','numbers','watermark','repair'];const id=o.mode;
 if(!allowed.includes(id))throw Error('Choose a supported batch operation.');
 const {runTool}=await import('./engine'),entries:Record<string,Uint8Array>={},report:string[]=[];let successful=0,total=0;
 for(let i=0;i<files.length;i++){
  progress('Batch '+(i+1)+' of '+files.length+'…');try{const result=await runTool(id as ToolId,[files[i]],o,s=>progress((i+1)+'/'+files.length+' · '+s));total+=result.bytes.length;if(total>250*1024*1024)throw Error('Batch output exceeds 250 MB.');entries[String(i+1).padStart(2,'0')+'-'+result.name]=result.bytes;successful++;report.push(files[i].name+': '+(result.note||'Completed'))}catch(e){report.push(files[i].name+': FAILED — '+(e instanceof Error?e.message:String(e)))}
 }
 if(!successful)throw Error('All batch operations failed: '+report.join(' | '));
 entries['batch-report.txt']=new TextEncoder().encode(report.join('\n'));return zipResult('batch-'+id,entries,successful+' of '+files.length+' documents processed. See the report for individual results.');
}
