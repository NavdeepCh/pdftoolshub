import {useEffect,useRef,useState} from 'react';
import {FileStack,X} from 'lucide-react';
import {tools,type Tool} from './tools';
import {tone} from './Mint';
import type {Result} from './engine';

declare global {
  interface Window {
    HubAndroid?:{choose:(name:string,mime:string)=>void;write:(base64:string,last:boolean)=>boolean};
    onHubSave?:(ok:boolean)=>void;
  }
}
export const androidApp=!!window.HubAndroid;

export function Inbox({open}:{open:(tool:Tool,files:File[])=>void}){
  const [visible,setVisible]=useState(()=>androidApp&&/^\?(share|view)=1$/.test(location.search));
  const [files,setFiles]=useState<File[]>([]);
  const [error,setError]=useState('');
  const dialog=useRef<HTMLDialogElement>(null);
  function close(){setVisible(false);history.replaceState(null,'','./');}
  useEffect(()=>{
    if(!visible)return;
    dialog.current?.showModal();
    const controller=new AbortController();
    const signal=controller.signal;
    void (async()=>{
      const list=await fetch('./selection',{signal});
      if(!list.ok)throw Error();
      const names:string[]=await list.json();
      if(!names.length||names.length>60)throw Error();
      const incoming:File[]=[];
      let total=0;
      for(const [i,name] of names.entries()){
        const response=await fetch('./input/'+i,{signal});
        if(!response.ok)throw Error();
        const file=await response.blob();
        total+=file.size;
        if(total>200*1024*1024||!file.size)throw Error();
        incoming.push(new File([file],name,{type:'application/pdf'}));
      }
      if(signal.aborted)return;
      if(location.search==='?view=1'){
        close();open(tools.find(t=>t.id==='preview')!,incoming);
      }else setFiles(incoming);
    })().catch(()=>{if(!signal.aborted)setError('Could not read the PDFs. Try sharing local copies under 200 MB in total.')});
    return ()=>controller.abort();
  },[visible]);
  if(!visible)return null;
  const choices=files.length>1?['merge','batch',...(files.length===2?['compare']:[])]:
    ['preview','compress','sign','split','merge','rotate','extract','annotate','watermark','protect','unlock','text','organize','delete','pdfjpg','pdfpng','numbers','crop','metadata','pdfword','pdfexcel','pdfppt','ocr','edittext','redact','repair','forms','certsign','extractimages'];
  return <div className="mint inbox" style={{padding:0,animation:'none'}}>
    <dialog ref={dialog} onCancel={close} aria-labelledby="shared-title">
      <section>
        <div><h2 id="shared-title">Shared PDFs</h2><button aria-label="Dismiss shared files" onClick={close}><X/></button></div>
        {!files.length?<p role="status">{error||'Opening on this device…'}</p>:<>
          <p style={{overflowWrap:'anywhere'}}><FileStack size={17}/> {files.length===1?files[0].name:files.length+' PDFs'} · Choose a tool</p>
          <div className="m-grid" style={{display:'grid',marginTop:16}}>
            {choices.map(id=>{
              const t=tools.find(item=>item.id===id)!;
              return <button style={{minHeight:98}} className="m-tile" data-tone={tone(t)} key={id} onClick={()=>{close();open(t,files)}}>
                <t.icon style={{color:'var(--icon)',width:26}}/><strong>{t.name}</strong>
              </button>
            })}
          </div>
        </>}
      </section>
    </dialog>
  </div>;
}

export function SaveDocument({result}:{result:Result}){
  const [status,setStatus]=useState('');
  const [saving,setSaving]=useState(false);
  function save(){
    if(!window.HubAndroid||window.onHubSave)return;
    setSaving(true);setStatus('');
    window.onHubSave=async ok=>{
      try{
        if(!ok)return;
        const data=result.bytes;
        const size=192*1024;
        for(let i=0;i<data.length||i===0;i+=size){
          const part=data.subarray(i,i+size);
          let binary='';
          for(let j=0;j<part.length;j+=8192)binary+=String.fromCharCode(...part.subarray(j,j+8192));
          if(!window.HubAndroid!.write(btoa(binary),i+size>=data.length))throw Error();
          if(i%(size*8)===0){
            setStatus('Saving… '+Math.round(100*Math.min(i+size,data.length)/Math.max(1,data.length))+'%');
            await new Promise(resolve=>setTimeout(resolve,0));
          }
        }
        setStatus('File saved.');
      }catch{setStatus('Save failed. Choose another location and try again.');}
      finally{delete window.onHubSave;setSaving(false);}
    };
    window.HubAndroid.choose(result.name,result.mime);
  }
  return <><button className="primary full" disabled={saving} onClick={save}>Save to device</button>
    {status&&<p role="status">{status}</p>}</>;
}
