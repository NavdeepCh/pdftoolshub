/* Isolated per-job qpdf WASM worker. Input and output live in its in-memory filesystem. */
importScripts('./qpdf/qpdf.js');
self.onmessage=async ({data})=>{
 const diagnostics=[];
 try{
  const q=await Module({noInitialRun:true,locateFile:name=>new URL('./qpdf/'+name,self.location.href).href,print:s=>diagnostics.push(String(s)),printErr:s=>diagnostics.push(String(s))});
  q.FS.writeFile('/input.pdf',new Uint8Array(data.bytes));
  let args;
  if(data.operation==='protect')args=['--encrypt',data.password,data.password,'256','--','/input.pdf','/output.pdf'];
  else if(data.operation==='unlock')args=['--password='+data.password,'--decrypt','/input.pdf','/output.pdf'];
  else args=['/input.pdf','/output.pdf'];
  const code=q.callMain(args);
  if(code!==0&&code!==3)throw Error(diagnostics.join('\n')||'qpdf failed (exit '+code+').');
  const bytes=q.FS.readFile('/output.pdf').slice();
  if(!bytes.length)throw Error('qpdf produced an empty document.');
  self.postMessage({bytes,warning:code===3},[bytes.buffer]);
 }catch(e){self.postMessage({error:String(e&&e.message||e)})}
};
