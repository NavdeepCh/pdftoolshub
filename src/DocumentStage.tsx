import {useEffect,useRef,useState} from 'react';
import {FileText,Files,ChevronLeft,ChevronRight,Minus,Plus,LoaderCircle,UploadCloud,AlertCircle,Maximize2,Image as ImageIcon} from 'lucide-react';
import type {openRender} from './render';

type PDF=Awaited<ReturnType<typeof openRender>>;
const thumbLimit=8;
function useDocument(file:File|undefined){
 const [state,setState]=useState<{file:File;doc:PDF}|null>(null),[error,setError]=useState('');
 useEffect(()=>{let cancelled=false,doc:PDF|undefined;setState(null);setError('');if(!file)return;
 (async()=>{try{const {openRender}=await import('./render');doc=await openRender(file);if(cancelled){await doc.destroy();return}setState({file,doc})}catch(e){if(!cancelled)setError(e instanceof Error?e.message:String(e))}})();
 return()=>{cancelled=true;if(doc)void doc.destroy().catch(()=>{})}},[file]);
 return {doc:state?.file===file?state?.doc:undefined,error}
}
export function DocumentStage({file,imageFile,filesPanel,page,setPage,chooseFiles,sourceCount,previewOutput,hasOutput,setPreviewOutput,sourceName}:{file?:File;imageFile?:File;filesPanel:React.ReactNode;page:number;setPage:(n:number)=>void;chooseFiles:()=>void;sourceCount:number|null;previewOutput:boolean;hasOutput:boolean;setPreviewOutput:(v:boolean)=>void;sourceName?:string;}) {
 const {doc,error}=useDocument(file),count=doc?.numPages||(previewOutput?null:sourceCount),validPage=count?Math.min(Math.max(1,page),count):1;
 const [zoom,setZoom]=useState(100),[thumbs,setThumbs]=useState<Record<number,string>>({}),[loading,setLoading]=useState(false),[renderError,setRenderError]=useState(''),[imageUrl,setImageUrl]=useState('');
 const canvasSlot=useRef<HTMLDivElement>(null);
 const group=Math.floor((validPage-1)/thumbLimit),groupStart=group*thumbLimit+1,groupEnd=count?Math.min(count,groupStart+thumbLimit-1):0;
 useEffect(()=>{setZoom(100);setThumbs({});},[file,imageFile]);
 useEffect(()=>{if(count&&page!==validPage)setPage(validPage)},[count,page,validPage,setPage]);
 useEffect(()=>{if(!imageFile){setImageUrl('');return}const url=URL.createObjectURL(imageFile);setImageUrl(url);return()=>URL.revokeObjectURL(url)},[imageFile]);
 useEffect(()=>{let cancelled=false;setThumbs({});if(!doc)return;const source=doc;
 (async()=>{const {renderPage}=await import('./render');for(let i=groupStart;i<=groupEnd;i++){if(cancelled)return;try{const {canvas}=await renderPage(source,i,.42,170);if(cancelled)return;const url=canvas.toDataURL('image/png');canvas.width=canvas.height=1;setThumbs(old=>({...old,[i]:url}))}catch{if(cancelled)return}}})();return()=>{cancelled=true}},[doc,groupStart,groupEnd]);
 useEffect(()=>{let cancelled=false;setRenderError('');if(!doc){setLoading(false);canvasSlot.current?.replaceChildren();return;}const source=doc;setLoading(true);
 (async()=>{try{const {renderPage}=await import('./render');const {canvas}=await renderPage(source,validPage,Math.min(2.5,1.2*zoom/100),2000);if(!cancelled&&canvasSlot.current){canvas.setAttribute('aria-label','Preview of page '+validPage);canvas.setAttribute('role','img');canvasSlot.current.replaceChildren(canvas)}}catch(e){if(!cancelled)setRenderError(e instanceof Error?e.message:String(e))}finally{if(!cancelled)setLoading(false)}})();
 return()=>{cancelled=true}},[doc,validPage,zoom]);
 const setPageSafe=(n:number)=>{if(count)setPage(Math.min(count,Math.max(1,n)))};
 return <>
 <div className="editor-left">{filesPanel}
 {file&&<section className="page-panel panel"><div className="panel-heading"><h2>Pages</h2>{count&&<small>{count} pages</small>}</div>{count?<>
 <div className="thumbnail-list" aria-label="Page thumbnails">{Array.from({length:groupEnd-groupStart+1},(_,i)=>i+groupStart).map(n=><button className={'thumbnail '+(validPage===n?'selected':'')} aria-label={'Go to page '+n} aria-current={validPage===n?'page':undefined} key={n} onClick={()=>setPageSafe(n)}>{thumbs[n]?<img src={thumbs[n]} alt=""/>:<span className="thumbnail-placeholder"><FileText size={23} strokeWidth={1.4}/></span>}<small>Page {n}</small></button>)}</div>
 {count>thumbLimit&&<div className="thumb-pagination"><button className="icon-button" aria-label="Previous page group" disabled={group===0} onClick={()=>setPageSafe(groupStart-thumbLimit)}><ChevronLeft size={16}/></button><span>{groupStart}–{groupEnd}</span><button className="icon-button" aria-label="Next page group" disabled={groupEnd===count} onClick={()=>setPageSafe(groupEnd+1)}><ChevronRight size={16}/></button></div>}</>:<p className="muted">Pages appear after the file is opened.</p>}</section>}
 </div>
 <section className="panel editor-center preview"><div className="preview-heading"><div className="preview-title"><h2>{previewOutput?'Output preview':'Document preview'}</h2>{sourceName&&!previewOutput&&<small title={sourceName}>{sourceName}</small>}</div>{hasOutput&&<div className="seg preview-tabs" aria-label="Preview version"><button className={!previewOutput?'on':''} aria-pressed={!previewOutput} onClick={()=>setPreviewOutput(false)}>Source</button><button className={previewOutput?'on':''} aria-pressed={previewOutput} onClick={()=>setPreviewOutput(true)}>Output</button></div>}</div>
 {file&&<div className="viewer-toolbar"><div className="pager"><button className="icon-button" aria-label="Previous page" disabled={!count||validPage<=1} onClick={()=>setPageSafe(validPage-1)}><ChevronLeft size={18}/></button><span>{count?validPage+' / '+count:'— / —'}</span><button className="icon-button" aria-label="Next page" disabled={!count||validPage>=count} onClick={()=>setPageSafe(validPage+1)}><ChevronRight size={18}/></button></div><div className="pager"><button className="icon-button" aria-label="Zoom out" disabled={zoom<=50} onClick={()=>setZoom(v=>Math.max(50,v-25))}><Minus size={16}/></button><span>{zoom}%</span><button className="icon-button" aria-label="Zoom in" disabled={zoom>=200} onClick={()=>setZoom(v=>Math.min(200,v+25))}><Plus size={16}/></button><button className="icon-button fit-button" title="Reset zoom" aria-label="Reset zoom" onClick={()=>setZoom(100)}><Maximize2 size={15}/></button></div></div>}
 <div className={'preview-area '+(!file&&!imageFile?'preview-empty':'')}>
 {file?<>
 {(loading||!doc&&!error)&&<div className="preview-loading"><LoaderCircle size={19} className="spin"/> Loading document…</div>}
 {(error||renderError)&&<div className="preview-error"><AlertCircle size={23}/><b>Preview unavailable</b><p>{error||renderError}</p></div>}
 <div className="canvas-scroll"><div className="canvas-slot" ref={canvasSlot} style={{width:zoom+'%','--zoom-factor':zoom/100,visibility:loading||error||renderError?'hidden':'visible'} as React.CSSProperties}/></div>
 </>:imageFile?<div className="image-stage">{imageUrl?<img src={imageUrl} alt={'Preview of '+imageFile.name}/>:<ImageIcon size={36}/>}<small>{imageFile.name}</small></div>:<div className="empty-doc"><span className="empty-doc-icon"><Files size={42} strokeWidth={1.2}/></span><h3>No document selected</h3><p>Choose a file to see a preview and its pages here.</p><button className="primary" onClick={chooseFiles}><UploadCloud size={17}/> Choose files</button></div>}
 </div>
 {file&&count&&<div className="viewer-footer"><span>{count} page{count===1?'':'s'}</span><span>Preview stays on your device</span></div>}
 </section>
 </>
}
