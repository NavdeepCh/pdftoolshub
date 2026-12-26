import {useEffect, useRef, useState} from 'react';
import {
  FileStack, Search, Sun, Moon, ShieldCheck, Menu, PanelLeftClose, PanelLeftOpen,
  LayoutGrid, Layers, Repeat, PenLine, Minimize2, ScanEye, Star, History,
  Construction, Shield, GitBranch, X, ChevronDown, Clock, List, type LucideIcon,
} from 'lucide-react';
import {tools, categories, type Tool, type ToolId} from './tools';
import {pathFor,native} from './routes';
import {MonitorDown,ArrowUpRight} from 'lucide-react';
import {roadmap} from './roadmap';

type Category = typeof categories[number];
type View = Category | 'Favorites' | 'Recent' | 'In progress';
type Props = {
  active: Tool | null;
  select: (t:Tool | null)=>void;
  children: React.ReactNode;
  dark: boolean;
  setDark: (v:boolean)=>void;
  favorites: ToolId[];
  recent: ToolId[];
  toggleFavorite: (id:ToolId)=>void;
  clearRecent: ()=>void;
};
const categoryIcons:Record<Category,LucideIcon> = {
  'All tools':LayoutGrid, Organize:Layers, Convert:Repeat, Edit:PenLine, Optimize:Minimize2, Read:ScanEye, Security:Shield
};
const labels:Record<View,string> = {
  'All tools':'Make PDFs work for you.', Organize:'Organize pages', Convert:'Convert files',
  Edit:'Edit a PDF', Optimize:'Optimize a PDF', Read:'Read a PDF', Security:'Secure a PDF',
  Favorites:'Your favorites', Recent:'Recently used', 'In progress':'In progress'
};

export function readIds(key:string):ToolId[]{
  try {
    const raw:unknown = JSON.parse(localStorage.getItem(key)||'[]');
    if(Array.isArray(raw)) return [...new Set(raw.filter((v):v is ToolId =>
      typeof v==='string' && tools.some(t=>t.id===v)))];
  } catch {}
  return [];
}
export function useToolHistory(key:string) {
  const [ids,setIds] = useState<ToolId[]>(()=>readIds(key));
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(ids))}catch{}},[key,ids]);
  return [ids,setIds] as const;
}

function Brand({home}:{home:()=>void}){
  return <button className="brand-button" onClick={home} aria-label="PDFToolsHub home">
    <span className="logo-mark"><FileStack size={22} strokeWidth={2.1}/></span>
    <strong className="brand-name">pdf<span>toolshub.</span></strong>
  </button>;
}

export function Dashboard({active, select, children, dark, setDark, favorites, recent, toggleFavorite, clearRecent}:Props){
  const [view,setView] = useState<View>('All tools');
  const [query,setQuery] = useState('');
  const [homeCollapsed,setHomeCollapsed] = useState(true);
  const [editorCollapsed,setEditorCollapsed] = useState(true);
  const [mobileOpen,setMobileOpen] = useState(false);
  const [list,setList] = useState(()=>{try{return localStorage.getItem('pdfhub-layout')==='list'}catch{return false}});
  const search = useRef<HTMLInputElement>(null);
  const navToggle = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const collapsed = active ? editorCollapsed : homeCollapsed;
  const setCollapsed = active ? setEditorCollapsed : setHomeCollapsed;
  const inTools = view!=='Recent' && view!=='Favorites' && view!=='In progress';
  const themeLabel = dark?'Switch to light mode':'Switch to dark mode';
  const ThemeIcon = dark ? Sun : Moon;
  const themeButton = <button className="icon-button theme-button" aria-label={themeLabel} title={themeLabel} onClick={()=>setDark(!dark)}><ThemeIcon size={20}/></button>;
  const closeMobile = ()=>{setMobileOpen(false);requestAnimationFrame(()=>navToggle.current?.focus())};
  const navigate = (v:View)=>{
    setView(v);
    setQuery('');
    if(active) select(null);
    setMobileOpen(false);
    window.scrollTo({top:0,behavior:'instant'});
  };
  const home = ()=>navigate('All tools');
  const menuButton = <button ref={navToggle} className="mobile-nav-trigger" aria-label="Open navigation" aria-expanded={mobileOpen} aria-controls="tool-menu" onClick={()=>setMobileOpen(true)}>
    <Menu size={22}/><span>Menu</span>
  </button>;
  useEffect(()=>{try{localStorage.setItem('pdfhub-layout',list?'list':'grid')}catch{}},[list]);
  useEffect(()=>{setMobileOpen(false)},[active?.id]);
  useEffect(()=>{
    const listener=(e:KeyboardEvent)=>{
      if(e.key==='/'&&!active&&!mobileOpen&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
        !['INPUT','TEXTAREA','SELECT'].includes((e.target as HTMLElement).tagName)){
        e.preventDefault();search.current?.focus();
      }
      if(e.key==='Escape'&&mobileOpen) closeMobile();
    };
    window.addEventListener('keydown',listener);
    return()=>window.removeEventListener('keydown',listener);
  },[active,mobileOpen]);
  useEffect(()=>{
    if(!mobileOpen)return;
    const media=matchMedia('(max-width:680px)');
    const onWidth=()=>{if(!media.matches)setMobileOpen(false)};
    media.addEventListener('change',onWidth);
    const prev=document.body.style.overflow;
    document.body.style.overflow='hidden';
    sidebar.current?.querySelector<HTMLButtonElement>('.sidebar-close')?.focus();
    return()=>{document.body.style.overflow=prev;media.removeEventListener('change',onWidth)};
  },[mobileOpen]);

  const navButton = (name:View,Icon:LucideIcon,count?:number)=>{
    const current = active ? active.category===name : view===name;
    return <button key={name} className={'nav-item '+(current?'nav-active':'')}
      aria-current={current?(active?'location':'page'):undefined} aria-label={name} title={name}
      onClick={()=>navigate(name)}>
      <Icon size={19} strokeWidth={1.9}/><span>{name}</span>{count!==undefined&&<small>{count}</small>}
    </button>;
  };
  const byIds = (ids:ToolId[])=>ids.map(id=>tools.find(t=>t.id===id)!).filter(Boolean);
  const listed = view==='Favorites'?byIds(favorites):view==='Recent'?byIds(recent):view==='In progress'?[]:
    tools.filter(t=>view==='All tools'||t.category===view);
  const term=query.trim().toLowerCase();
  const matches=(t:{name:string;desc:string})=>!term||(t.name+' '+t.desc).toLowerCase().includes(term);
  const visible=listed.filter(matches);
  const forthcoming=roadmap.filter(t=>matches(t)&&(view==='All tools'||view==='In progress'||view===t.category));

  const scene = <header className="landscape">
    <div className="mobile-header"><Brand home={home}/>{themeButton}</div>
    <div className="landscape-content">
      {!native&&<a className="desktop-banner" href="./desktop.html"><MonitorDown size={24}/><span><strong>Skip the website. Right-click your PDF.</strong><small>Merge or compress in File Explorer · Get the Windows app</small></span><ArrowUpRight size={18}/></a>}
      <h1>{inTools?<>Make PDFs work <span>for you.</span></>:labels[view]}</h1>
      <div className="privacy-line">
        <span className="privacy-icon"><ShieldCheck size={20}/></span>
        <div><strong>Private by design. No uploads.</strong><span>Files are processed on your computer or phone.</span></div>
      </div>
      <div className="search" role="search">
        <Search size={21} strokeWidth={1.9}/>
        <input ref={search} type="text" inputMode="search" enterKeyHint="search" autoComplete="off" spellCheck={false}
          placeholder={view==='All tools'?'Find a tool…':'Search in '+view+'…'}
          aria-label="Find a tool" value={query} onChange={e=>setQuery(e.target.value)}
          onKeyDown={e=>{
            if(e.key==='Escape'){if(query)setQuery('');else e.currentTarget.blur()}
            if(e.key==='Enter'&&!e.nativeEvent.isComposing){
              if(visible.length===1&&term)select(visible[0]);
              else {e.currentTarget.blur();document.getElementById('toolbox')?.scrollIntoView({block:'start'})}
            }
          }}/>
        {query?<button className="clear-search" aria-label="Clear search" onClick={()=>{setQuery('');search.current?.focus()}}><X size={18}/></button>:<kbd aria-hidden="true">/</kbd>}
      </div>
    </div>
  </header>;

  return <div className={'app-shell '+(collapsed?'nav-collapsed':'')+(active?' editor-shell':'')}>
    {mobileOpen&&<button tabIndex={-1} className="mobile-overlay" aria-label="Close navigation" onClick={closeMobile}/>}
    <aside id="tool-menu" ref={sidebar} className={'sidebar '+(mobileOpen?'mobile-open':'')} aria-label="Navigation">
      <div className="sidebar-brand">
        <Brand home={home}/>
        <button className="icon-button sidebar-close" aria-label="Close sidebar" onClick={closeMobile}><X size={20}/></button>
      </div>
      <div className="sidebar-body">
        <p className="nav-label">Workspace</p>
        <nav className="nav-group" aria-label="PDF utilities">{categories.map(c=>navButton(c,categoryIcons[c],c==='All tools'?tools.length:undefined))}</nav>
        <hr/>
        <p className="nav-label">Your library</p>
        <nav className="nav-group" aria-label="Personal tools">{navButton('Favorites',Star,favorites.length||undefined)}{navButton('Recent',History)}</nav>
        {roadmap.length>0&&<><hr/><nav className="nav-group" aria-label="Roadmap">{navButton('In progress',Construction,roadmap.length)}</nav></>}
      </div>
      <div className="sidebar-foot">
        <a className="nav-item github-link" href="https://github.com/NavdeepCh/pdftoolshub" target="_blank" rel="noreferrer" title="GitHub"><GitBranch size={19}/><span>GitHub</span></a>
        <button className="nav-item theme-nav" onClick={()=>setDark(!dark)} aria-label={themeLabel} title={themeLabel}>
          <ThemeIcon size={19}/><span>{dark?'Light':'Dark'} mode</span>
        </button>
        <button className="nav-item collapse-button" onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} aria-expanded={!collapsed} title={collapsed?'Expand sidebar':'Collapse sidebar'}>
          {collapsed?<PanelLeftOpen size={19}/>:<PanelLeftClose size={19}/>}<span>{collapsed?'Expand':'Collapse sidebar'}</span>
        </button>
      </div>
    </aside>
    <div className="app-content" inert={mobileOpen}>
      {active?<main className="main editor-main">
        <div className="editor-mobile-head">{menuButton}<Brand home={home}/>{themeButton}</div>
        {children}
      </main>:<>
        <main className="dashboard-main">
          {scene}
          <section id="toolbox" className="toolbox" aria-label="PDF tools">
            <div className="tool-bar">
              {inTools?<><div className="filters" role="group" aria-label="Filter tools">{categories.map(c=>
                <button key={c} className={'filter '+(view===c?'active':'')} aria-pressed={view===c}
                  onClick={()=>setView(c)}>{c}</button>)}
              </div>
              <div className="phone-filters">
                <span>{view}</span><ChevronDown size={19}/>
                <select aria-label="Filter tools" value={view} onChange={e=>setView(e.target.value as Category)}>
                  {categories.map(c=><option key={c}>{c}</option>)}
                </select>
              </div></>:<h2>{view}</h2>}
              <div className="bar-actions">
                {view==='Recent'&&recent.length>0&&<button className="plain" onClick={clearRecent}>Clear recent tools</button>}
                <div className="view-toggle" role="group" aria-label="Tool layout">
                  <button aria-label="Grid view" title="Grid view" aria-pressed={!list} onClick={()=>setList(false)}><LayoutGrid size={18}/></button>
                  <button aria-label="List view" title="List view" aria-pressed={list} onClick={()=>setList(true)}><List size={20}/></button>
                </div>
              </div>
            </div>
            <p role="status" className={term?'search-status':'sr-only'}>{visible.length} available{forthcoming.length>0?' · '+forthcoming.length+' in progress':''}</p>
            {!!visible.length&&<div className={'tool-grid'+(list?' list-view':'')}>
              {visible.map(t=><article className="tool-tile" key={t.id}>
                <a className="tool-card" href={pathFor(t)} onClick={e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();select(t)}}}>
                  <span className={'tool-icon '+t.tone}><t.icon size={23} strokeWidth={1.85}/></span>
                  <span className="card-text"><strong>{t.name}</strong><span>{t.desc}</span></span>
                </a>
                <button className={'favorite-button '+(favorites.includes(t.id)?'starred':'')}
                  onClick={()=>toggleFavorite(t.id)} aria-label={(favorites.includes(t.id)?'Remove favorite ':'Add favorite ')+t.name}
                  aria-pressed={favorites.includes(t.id)} title={favorites.includes(t.id)?'Remove favorite':'Add favorite'}>
                  <Star size={18} fill={favorites.includes(t.id)?'currentColor':'none'} strokeWidth={1.75}/>
                </button>
              </article>)}
            </div>}
            {!native&&<a className="mobile-desktop-link" href="./desktop.html"><MonitorDown size={20}/>Right-click PDFs on Windows · Get the app<ArrowUpRight size={16}/></a>}
            {!visible.length&&!forthcoming.length&&<div className="empty">
              <span className="empty-icon">{term?<Search size={25}/>:view==='Favorites'?<Star size={25}/>:<History size={25}/>}</span>
              <b>{term?'No matching tools':view==='Favorites'?'No favorites yet':'No recent tools yet'}</b>
              <span>{term?'Try another name or clear the search.':view==='Favorites'?'Star a tool to keep it here.':'Tools you open will appear here.'}</span>
              <button className="quiet" onClick={()=>term?setQuery(''):home()}>{term?'Reset search':'Browse all tools'}</button>
            </div>}
            {!!forthcoming.length&&<section className={'roadmap'+(view==='In progress'?' roadmap-only':'')} aria-label="Upcoming tools">
              {view!=='In progress'&&<div className="section-head"><h2>In progress</h2><p>{forthcoming.length} planned</p></div>}
              <div className={'tool-grid future-grid'+(list?' list-view':'')}>
                {forthcoming.map(t=><article className="future-tool" key={t.id} aria-label={t.name+' — In progress, unavailable'}>
                  <span className={'tool-icon '+t.tone}><t.icon size={22} strokeWidth={1.7}/></span>
                  <span className="future-status"><Clock size={13}/>In progress</span>
                  <div className="card-text"><strong>{t.name}</strong><span>{t.desc}</span></div>
                </article>)}
              </div>
            </section>}
            <footer className="dashboard-footer"><ShieldCheck size={19}/><div><strong>Your files are yours.</strong><span>All {tools.length} tools process files locally. No document uploads, accounts or servers needed for processing.</span></div></footer>
          </section>
        </main>
        <nav className="phone-dock" aria-label="Quick access">
          <button aria-current={inTools?'page':undefined} onClick={home}><LayoutGrid size={21}/><span>Tools</span></button>
          <button aria-current={view==='Favorites'?'page':undefined} onClick={()=>navigate('Favorites')}><Star size={22}/><span>Favorites</span></button>
          <button aria-current={view==='Recent'?'page':undefined} onClick={()=>navigate('Recent')}><History size={22}/><span>Recent</span></button>
          {menuButton}
        </nav>
      </>}
    </div>
  </div>;
}
