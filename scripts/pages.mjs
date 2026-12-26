import {readFileSync,writeFileSync,readdirSync,statSync,mkdirSync} from 'node:fs';
import {zipSync} from 'fflate';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {tools} from '../src/tools.ts';
const slug=t=>t.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html';
const home=readFileSync('dist/index.html','utf8');
const pages=new Set();
function page(name,title,desc){
 if(pages.has(name))throw Error('Duplicate route '+name);
 pages.add(name);
 writeFileSync('dist/'+name,home.replace(/<title>.*?<\/title>/,'<title>'+title+' | PDFToolsHub</title>').replace(/name="description" content="[^"]*"/,'name="description" content="'+desc+'"'));
}
for(const t of tools)page(slug(t),t.name,t.desc+' Process files locally in your browser without uploading them.');
const files={};
function collect(dir){
 for(const item of readdirSync(dir)){
  if(dir==='dist'&&(item==='downloads'||item==='desktop.html'))continue;
  const path=dir+'/'+item;
  if(statSync(path).isDirectory())collect(path);
  else files[path.slice(5)]=readFileSync(path);
 }
}
collect('dist');
writeFileSync('desktop/site.zip',zipSync(files,{level:6}));
writeFileSync('desktop/tools.json',JSON.stringify(Object.fromEntries(tools.map(t=>[t.id,{name:t.name,path:slug(t)}]))));
mkdirSync('dist/downloads',{recursive:true});
const exe='PDFToolsHub-Windows-x64.exe';
execFileSync(process.env.GO||'go',['build','-trimpath','-ldflags=-s -w -H=windowsgui','-o','../dist/downloads/'+exe,'.'],{cwd:'desktop',env:{...process.env,GOOS:'windows',GOARCH:'amd64',CGO_ENABLED:'0'},stdio:'inherit'});
const binary=readFileSync('dist/downloads/'+exe);
const hash=createHash('sha256').update(binary).digest('hex');
writeFileSync('dist/downloads/'+exe+'.sha256',hash+'  '+exe+'\n');
page('desktop.html','Download for Windows','Merge and compress PDFs from File Explorer with PDFToolsHub for Windows.');
writeFileSync('dist/desktop.html',readFileSync('dist/desktop.html','utf8').replace('<head>','<head><meta name="installer" content="'+(binary.length/1048576).toFixed(1)+' MB">'));
console.log(pages.size+' pages, Windows x64 '+binary.length+' bytes, SHA-256 '+hash);
