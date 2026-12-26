import {useEffect,useRef,useState} from 'react';
import {LoaderCircle,AlertCircle} from 'lucide-react';
import type {openRender} from './render';

type PDF=Awaited<ReturnType<typeof openRender>>;
export type CompressionControl={strength:number;disabled:boolean;setStrength:(n:number)=>void};
export function CompressionSlider({control:{strength,disabled,setStrength}}:{control:CompressionControl}){
 return <div className="compression-control">
  <label className="field">
   <span className="compression-label">Compression strength <strong>{strength===0?'Lossless':strength+'%'}</strong></span>
   <input type="range" min="0" max="100" step="1" value={strength} disabled={disabled} aria-label="Compression strength" aria-valuetext={strength===0?'Lossless, original quality':strength+' percent compression strength'} onChange={e=>setStrength(+e.target.value)}/>
   <span className="compression-label compression-endpoints"><span>Original quality</span><span>Smaller file</span></span>
  </label>
 </div>
}
const formatBytes=(n:number)=>n>=1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB';
export function CompressionPreview({doc,page,strength,zoom,fileSize,paused}:{doc:PDF;page:number;strength:number;zoom:number;fileSize:number;paused:boolean}){
 const original=useRef<HTMLCanvasElement>(null),lossless=useRef<HTMLCanvasElement>(null);
 const [source,setSource]=useState<{doc:PDF;page:number;width:number;height:number}|null>(null);
 const [sample,setSample]=useState<{doc:PDF;page:number;strength:number;url:string;bytes:number}|null>(null);
 const [sourceError,setSourceError]=useState(''),[sampleError,setSampleError]=useState('');
 const currentSource=source?.doc===doc&&source?.page===page?source:null;
 const currentSample=sample?.doc===doc&&sample?.page===page&&sample?.strength===strength?sample:null;
 // Cache the original rendering across slider changes. The source is not re-rendered when the strength moves.
 useEffect(()=>{
  let cancelled=false;const controller=new AbortController();setSource(null);setSourceError('');
  (async()=>{try{
   const {renderPage}=await import('./render');
   const {canvas,width,height}=await renderPage(doc,page,2.25,2400,controller.signal);
   try{if(cancelled||!original.current)return;const target=original.current;target.width=canvas.width;target.height=canvas.height;target.getContext('2d')!.drawImage(canvas,0,0);setSource({doc,page,width,height})}
   finally{canvas.width=canvas.height=1;}
  }catch(e){if(!cancelled)setSourceError(e instanceof Error?e.message:String(e));}})();
  return()=>{cancelled=true;controller.abort();};
 },[doc,page]);
 // At the zero setting use the original pixels, not a lossy JPEG round-trip.
 useEffect(()=>{
  if(strength!==0||!currentSource||!original.current||!lossless.current)return;
  const from=original.current,to=lossless.current;to.width=from.width;to.height=from.height;to.getContext('2d')!.drawImage(from,0,0);
  return()=>{to.width=to.height=1;};
 },[currentSource,strength]);
 // Debounce only the selected-page preview, not the whole document. Drop superseded results.
 useEffect(()=>{
  let cancelled=false,url:string|undefined;const controller=new AbortController();
  setSample(null);setSampleError('');
  if(strength===0||paused)return;
  const timeout=window.setTimeout(async()=>{
   try{const {compressPage}=await import('./compression');const {blob}=await compressPage(doc,page,strength,controller.signal);
    if(cancelled)return;url=URL.createObjectURL(blob);setSample({doc,page,strength,url,bytes:blob.size});
   }catch(e){if(!cancelled)setSampleError(e instanceof Error?e.message:String(e));}
  },180);
  return()=>{cancelled=true;controller.abort();window.clearTimeout(timeout);if(url)URL.revokeObjectURL(url);};
 },[doc,page,strength,paused]);
 const roughBytes=currentSample?Math.min(fileSize,(currentSample.bytes+1000)*doc.numPages+1000):null;
 const saving=roughBytes===null?null:Math.max(0,Math.round((1-roughBytes/fileSize)*100));
 const ready=!!currentSource&&(strength===0||!!currentSample);
 return <div className="compression-preview">
  <div className="compression-summary" role="status" aria-live="polite">
   <span>Original <b>{formatBytes(fileSize)}</b></span>
   <span>{strength===0?<>Output <b>Calculated on save</b></>:roughBytes!==null?<>Est. output <b>~{formatBytes(roughBytes)}</b> <small className="compression-saving">{saving}% smaller</small></>:sampleError||sourceError?<span>Estimate unavailable</span>:<><LoaderCircle className="spin" size={13}/> {paused?'Compressing document…':'Updating preview…'}</>}</span>
  </div>
  <div className="compression-scroll">
   <div className="compression-comparison" style={{width:zoom+'%','--comparison-scale':zoom/100} as React.CSSProperties}>
    <div className="compression-pane">
     <div className="compression-pane-heading">Original</div>
     <div className="compression-paper" style={{aspectRatio:currentSource?currentSource.width/currentSource.height:undefined}}>
      <canvas ref={original} role="img" aria-label={'Preview of page '+page} style={{visibility:currentSource?'visible':'hidden'}}/>
      {!currentSource&&!sourceError&&<div className="compression-wait"><LoaderCircle className="spin" size={17}/> Loading page…</div>}
     </div>
    </div>
    <div className="compression-pane">
     <div className="compression-pane-heading">Compressed <small>{strength===0?'Lossless':strength+'%'}</small></div>
     <div className="compression-paper" style={{aspectRatio:currentSource?currentSource.width/currentSource.height:undefined}}>
      {strength===0?<canvas ref={lossless} role="img" aria-label={'Compressed page '+page} style={{visibility:ready?'visible':'hidden'}}/>:currentSample?<img src={currentSample.url} alt={'Compressed page '+page}/>:null}
      {!ready&&!sampleError&&!sourceError&&<div className="compression-wait"><LoaderCircle className="spin" size={17}/> {paused?'Compressing…':'Generating preview…'}</div>}
      {(sampleError||sourceError)&&<div className="compression-wait"><AlertCircle size={17}/> Preview unavailable</div>}
     </div>
    </div>
   </div>
  </div>
  <p className="compression-caption">{sourceError||sampleError?sourceError||sampleError:strength===0?'Visual quality stays unchanged at the lossless setting.':'Size estimate uses page '+page+' of '+doc.numPages+'; other pages may compress differently. The original is kept if the final result is not smaller.'}</p>
 </div>
}
