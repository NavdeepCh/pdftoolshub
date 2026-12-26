// The preview and final compressor must use the same rendering and encoding settings.
import {renderPage,canvasBlob,type openRender} from './render';

export function compressionSettings(strength:number){
 const t=(Math.max(1,Math.min(100,strength))-1)/99;
 return {scale:2.25-1.6*t,quality:.96-.71*t};
}
export async function compressPage(doc:Awaited<ReturnType<typeof openRender>>,page:number,strength:number,signal?:AbortSignal){
 const {scale,quality}=compressionSettings(strength);
 const {canvas,width,height}=await renderPage(doc,page,scale,2400,signal);
 try{
  signal?.throwIfAborted();
  const blob=await canvasBlob(canvas,'image/jpeg',quality);
  return {blob,width,height};
 }finally{canvas.width=canvas.height=1;}
}
