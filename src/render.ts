import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjs.GlobalWorkerOptions.workerSrc=workerUrl;
export async function openRender(file:File|Uint8Array){const bytes=file instanceof File?new Uint8Array(await file.arrayBuffer()):file.slice();return pdfjs.getDocument({data:bytes,isEvalSupported:false,useSystemFonts:true,cMapUrl:new URL('./pdfjs/cmaps/',window.location.href).href,cMapPacked:true,standardFontDataUrl:new URL('./pdfjs/standard_fonts/',window.location.href).href}).promise;}
export async function renderPage(doc:Awaited<ReturnType<typeof openRender>>,pageNo:number,scale=1.5,maxDimension=2400,signal?:AbortSignal){
 signal?.throwIfAborted();
 const page=await doc.getPage(pageNo),original=page.getViewport({scale:1});const viewport=page.getViewport({scale:Math.min(scale,maxDimension/Math.max(original.width,original.height))});
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.ceil(viewport.width));canvas.height=Math.max(1,Math.ceil(viewport.height));
 const context=canvas.getContext('2d',{alpha:false});if(!context)throw Error('Canvas is unavailable.');
 const task=page.render({canvasContext:context,viewport,background:'white'}),abort=()=>task.cancel();
 signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
 try{await task.promise;return {canvas,width:original.width,height:original.height};}
 catch(e){canvas.width=canvas.height=1;throw e;}
 finally{signal?.removeEventListener('abort',abort);page.cleanup();}
}
export function canvasBlob(canvas:HTMLCanvasElement,type='image/png',quality=0.9):Promise<Blob>{return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Image encoding failed.')),type,quality));}
