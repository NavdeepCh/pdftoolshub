import {Fragment,useEffect,useRef,useState} from 'react';
import {FileStack,Download,Smartphone,Menu,Star,History,LayoutGrid,Shapes,Search,ShieldCheck,X,List,Moon,Sun,GitBranch,Check} from 'lucide-react';
import {categories,tools,type Tool,type ToolId} from './tools';
import {native,pathFor} from './routes';
import {WindowsPromo} from './WindowsPromo';
import type {Props,View} from './Dashboard';

const apk='./downloads/PDFToolsHub-Android.apk';

function AndroidPromo(){
  return <section className="android-promo" aria-label="PDFToolsHub for Android">
    <div>
      <strong><Smartphone size={18}/>Android app <small>Beta</small></strong>
      <p>Share PDFs from your phone to merge or compress them offline.</p>
    </div>
    <div>
      <a href={apk} download aria-label="Download Android APK"><Download size={17}/>Download APK</a>
      <span>Android 8+ · 11.8 MB</span>
    </div>
  </section>;
}

export const mintMedia=matchMedia('(max-width:680px), (pointer:coarse) and (max-width:1024px)');
export function useMint(){
  const [mint,set]=useState(mintMedia.matches);
  useEffect(()=>{
    const change=()=>set(mintMedia.matches);
    mintMedia.addEventListener('change',change);
    return ()=>mintMedia.removeEventListener('change',change);
  },[]);
  return mint;
}
const tones:Partial<Record<ToolId,string>>={
  merge:'mint',split:'violet',compress:'peach',rotate:'blue',organize:'rose',extract:'butter',
  delete:'rose',jpgpdf:'mint',pdfjpg:'blue',pdfpng:'blue',text:'butter',sign:'violet',
  watermark:'violet',numbers:'peach',crop:'mint',metadata:'butter',preview:'mint',
};
export const tone=(t:Tool)=>tones[t.id]||({teal:'mint',amber:'peach',rose:'rose',blue:'blue',violet:'violet'}[t.tone]);
const keywords:Partial<Record<ToolId,string>>={
  merge:'join append unite',split:'separate divide',compress:'shrink smaller mb kb size',
  organize:'arrange sort rearrange move',jpgpdf:'photo picture jpeg',pdfjpg:'picture photo',
  preview:'open view reader',ocr:'recognition scan text',protect:'lock secure encrypt',
  unlock:'decrypt',redact:'black out hide',pdfword:'docx',pdfexcel:'xlsx',pdfppt:'pptx',sign:'autograph'
};
type Sheet='Menu'|'Categories'|'Privacy'|Tool;
type HomeProps=Props & {view:View; query:string; setQuery:(v:string)=>void; navigate:(v:View)=>void;
  list:boolean; setList:(v:boolean)=>void; setView:(v:View)=>void};

export function MintHome({view,query,setQuery,navigate,list,setList,setView,select,dark,setDark,
  favorites,recent,toggleFavorite,clearRecent}:HomeProps){
  const [sheet,setSheet]=useState<Sheet|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const rail=useRef<HTMLDivElement>(null);
  const timer=useRef<number>(0);
  const held=useRef(false);
  const stop=()=>clearTimeout(timer.current);
  useEffect(()=>{
    const shortcut=(e:KeyboardEvent)=>{
      if(e.key==='/'&&!dialog.current?.open&&!e.metaKey&&!e.altKey&&!e.ctrlKey&&e.target!==input.current){
        e.preventDefault();input.current?.focus();
      }
    };
    window.addEventListener('keydown',shortcut);
    return ()=>{stop();window.removeEventListener('keydown',shortcut)};
  },[]);
  useEffect(()=>{
    if(sheet)dialog.current?.showModal();
    else dialog.current?.close();
  },[sheet]);
  useEffect(()=>{
    rail.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({
      block:'nearest',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  },[view]);
  const ids=view==='Favorites'?favorites:view==='Recent'?recent:null;
  const pool=ids?ids.map(id=>tools.find(t=>t.id===id)!):tools.filter(t=>view==='All tools'||t.category===view);
  const words=query.toLowerCase().trim().split(/\s+/);
  const results=pool.filter(t=>{
    const index=[t.name,t.desc,t.category,keywords[t.id]].join(' ').toLowerCase();
    return words.every(word=>index.includes(word));
  });
  const close=()=>setSheet(null);
  const go=(v:View)=>{close();navigate(v)};
  const title=typeof sheet==='object'?sheet?.name:sheet;
  const Theme=dark?Sun:Moon;
  const Layout=list?LayoutGrid:List;
  return <main className="mint">
    <header>
      <button className="m-brand" aria-label="PDFToolsHub home" onClick={()=>go('All tools')}><FileStack/>PDFToolsHub</button>
      <button aria-label="File privacy" onClick={()=>setSheet('Privacy')}><ShieldCheck/></button>
      <button aria-label="Open navigation" onClick={()=>setSheet('Menu')}><Menu/></button>
    </header>
    <h1>{ids?view:<>Your PDF <span>toolkit.</span></>}</h1>
    <div className="m-search" role="search">
      <Search size={20}/><input ref={input} inputMode="search" aria-label="Find a tool" value={query}
        placeholder={ids?'Search '+view.toLowerCase():'Search '+tools.length+' tools'}
        onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{
          if(e.key==='Escape')setQuery('');
          if(e.key==='Enter'&&!e.nativeEvent.isComposing){
            if(results.length===1)select(results[0]);else input.current?.blur();
          }
        }}/>
      {query&&<button aria-label="Clear search" onClick={()=>{setQuery('');input.current?.focus()}}><X size={19}/></button>}
    </div>
    {!ids?<div className="m-rail" ref={rail} role="group" aria-label="Filter tools">
      {categories.map(c=><button key={c} aria-pressed={view===c} onClick={()=>setView(c)}><span>{c==='All tools'?'All':c}</span></button>)}
    </div>:<div className="m-help">{view==='Recent'?<button disabled={!recent.length} onClick={clearRecent}>Clear recent tools</button>:'Hold a tool or use its star to manage favorites.'}</div>}
    <span className="sr-only" role="status">{results.length} tools</span>
    <div className={'m-grid'+(list?' list-view':'')} key={view+query}>
      {results.map((t,i)=><Fragment key={t.id}>
        <a href={pathFor(t)} className="m-tile" data-tone={tone(t)}
          onPointerDown={e=>{
            stop();held.current=false;
            if(e.button===0)timer.current=window.setTimeout(()=>{held.current=true;setSheet(t)},500);
          }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
          onContextMenu={e=>{e.preventDefault();stop();held.current=true;setSheet(t)}}
          onClick={e=>{
            if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
            e.preventDefault();if(!held.current||!e.detail)select(t);held.current=false;
          }}>
          <t.icon size={29} strokeWidth={1.9}/><strong>{t.name}</strong>
        </a>
        {!native&&!ids&&view==='All tools'&&!query.trim()&&(
          i===8?<AndroidPromo/>:i===17?<WindowsPromo compact/>:null
        )}
      </Fragment>)}
    </div>
    {!results.length&&<section className="m-empty">
      <Search/><h2>{query?'No matching tools':ids?view==='Favorites'?'No favorites yet':'No recent tools yet':'No tools here'}</h2>
      <p>{query?'Try another keyword or search all tools.':view==='Favorites'?'Hold a tool or tap the star in its workspace.':'Tools you open will appear here.'}</p>
      <button onClick={()=>go('All tools')}>Browse all tools</button>
    </section>}
    <nav aria-label="Quick access">
      {([['Tools',LayoutGrid],['Favorites',Star],['Recent',History],['Categories',Shapes]] as const).map(([name,Icon])=>
        <button key={name} aria-current={(sheet==='Categories'?name==='Categories':ids?view===name:name==='Tools')?'page':undefined}
          onClick={()=>name==='Categories'?setSheet(name):go(name==='Tools'?'All tools':name)}><Icon size={22}/>{name}</button>)}
    </nav>
    <dialog ref={dialog} aria-labelledby="m-title" onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}>
      <section><div><h2 id="m-title">{title}</h2><button aria-label="Close" onClick={close}><X/></button></div>
      {sheet==='Privacy'&&<p>Files are processed in your browser and never uploaded. Only preferences and tool history are saved locally. You can clear your history in Recent.</p>}
      {sheet==='Menu'&&<>
        <button onClick={()=>setDark(!dark)}><Theme/>{dark?'Light':'Dark'} mode</button>
        <button onClick={()=>{setList(!list);close()}}><Layout/>{list?'Grid':'List'} view</button>
        <button onClick={()=>setSheet('Privacy')}><ShieldCheck/>File privacy</button>
        {!native&&<a href={apk} download><Download/>Download Android APK · Beta</a>}
        {!native&&<a href="./desktop.html"><FileStack/>Get the Windows App ↗</a>}
        <a href="https://github.com/NavdeepCh/pdftoolshub" rel="noreferrer" target="_blank"><GitBranch/>GitHub ↗</a>
        <p>Hold any tool or use the star in its workspace to change favorites.</p>
      </>}
      {sheet==='Categories'&&categories.map(c=><button key={c} onClick={()=>go(c)}>{c}{view===c&&<Check/>}</button>)}
      {sheet&&typeof sheet==='object'&&<><p>{sheet.desc}</p><button onClick={()=>{toggleFavorite(sheet.id);close()}}><Star/>{favorites.includes(sheet.id)?'Remove from favorites':'Add to favorites'}</button></>}
      </section>
    </dialog>
  </main>
}

export function RegionSheet({mobile,children,summary}:{mobile:boolean;children:React.ReactNode;summary:string}){
  const ref=useRef<HTMLDialogElement>(null);
  if(!mobile)return <>{children}</>;
  return <>
    <button className="secondary full" onClick={()=>ref.current?.showModal()}>Edit region · {summary}</button>
    <dialog className="m-region" ref={ref} aria-label="Edit region">
      <h2>Edit region</h2>
      {children}
      <button className="secondary full" onClick={()=>ref.current?.close()}>Done</button>
    </dialog>
  </>
}
