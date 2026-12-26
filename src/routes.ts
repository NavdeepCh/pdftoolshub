import {tools,type Tool} from './tools';
export const pathFor=(t:Tool)=>t.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.html';
export const currentTool=()=>tools.find(t=>location.hash?t.id===location.hash.slice(1):location.pathname.endsWith('/'+pathFor(t)))||null;
export const native=!!document.querySelector('meta[name="desktop-session"]');
export async function selectedFiles(){
 const response=await fetch('./selection');
 if(!response.ok)throw Error('The desktop session expired. Open the files again from Explorer.');
 const names:string[]=await response.json();
 const files:File[]=[];
 for(const [index,name] of names.entries()){
  const r=await fetch('./input/'+index);
  if(!r.ok)throw Error('Could not read '+name);
  files.push(new File([await r.blob()],name,{type:'application/pdf'}));
 }
 return files;
}
if(native)window.setInterval(()=>{void fetch('./ping').catch(()=>{})},45000);
