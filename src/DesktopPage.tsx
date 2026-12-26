import {ArrowLeft,Download,FileStack,ShieldCheck,Combine,Minimize2,Scissors,FileText,ChevronRight,MousePointer2} from 'lucide-react';
import './desktop.css';
export function DesktopPage(){
 const size=document.querySelector<HTMLMetaElement>('meta[name=installer]')?.content;
 const url='./downloads/PDFToolsHub-Windows-x64.exe';
 return <main className="desktop-page">
  <header><a href="./" className="brand-button"><span className="logo-mark"><FileStack size={22}/></span><strong className="brand-name">pdf<span>toolshub.</span></strong></a><a href="./" className="back"><ArrowLeft size={16}/>All tools</a></header>
  <section className="desktop-hero">
   <div><strong className="desktop-kicker">PDFToolsHub for Windows</strong>
    <h1>Your PDF tools,<br/><em>one right-click away.</em></h1>
    <p>Select your PDFs in File Explorer. Right-click to merge, compress or convert them without opening a website or picking the files again.</p>
    <a className="primary" download href={url}><Download size={20}/> Download for Windows</a>
    <small>Windows 10 / 11 · x64 · Beta {size&&'· '+size} · Requires Edge</small>
    <small>Unsigned installer. Windows may show a publisher warning. <a href={url+'.sha256'}>SHA-256</a></small>
   </div>
   <div className="menu-demo" aria-label="Example right-click menu">
    <div><FileText/> Assignment.pdf</div><div><FileText/> Appendix.pdf</div>
    <div className="demo-selected"><FileStack/> PDFToolsHub <ChevronRight/><MousePointer2 fill="white"/></div>
    <aside><small>Most used</small><div><Combine/> Merge PDF</div><div><Minimize2/> Compress PDF</div><hr/><small>Recent</small><div><Scissors/> Split PDF</div></aside>
   </div>
  </section>
  <section className="desktop-steps">
   <div><h2>Install once</h2><p>Run the installer and confirm the per-user installation. It adds PDFToolsHub to the PDF right-click menu and Start menu.</p></div>
   <div><h2>Pick your files</h2><p>Right-click one or several PDFs and choose PDFToolsHub. On Windows 11, choose “Show more options” first if needed.</p></div>
   <div><h2>Review and save</h2><p>Check page order or compression quality in the app and save a new copy. Frequent and recent actions move into easy reach.</p></div>
  </section>
  <footer><ShieldCheck/> <div><strong>Works offline on your PC</strong><p>The app uses a local connection to Edge. It remembers tool choices and counts, without saving filenames in your usage history. Remove it from Windows Settings → Apps.</p></div></footer>
 </main>
}
