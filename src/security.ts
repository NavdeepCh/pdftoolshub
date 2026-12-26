import {PDFDocument} from 'pdf-lib';
import {Buffer} from 'buffer';
import type * as Forge from 'node-forge';
import {baseName,fileBytes,pdfMime,textResult,pdfResult,copyRenderedPage} from './document-utils';
import type {Result,Options} from './engine';

async function executeQpdf(file:File,operation:'protect'|'unlock'|'repair',password:string,progress:(s:string)=>void):Promise<Result>{
 if(operation==='protect'&&!password.trim())throw Error('Enter a nonempty encryption password.');
 if(operation!=='repair'&&password.includes('\0'))throw Error('Passwords cannot contain null bytes.');
 progress('Running the local PDF security engine…');
 const input=await fileBytes(file);
 return new Promise<Result>((resolve,reject)=>{
 const worker=new Worker(new URL('./qpdf-worker.js',location.href));const name=baseName(file.name)+'-'+(operation==='protect'?'protected':operation==='unlock'?'unlocked':'repaired')+'.pdf';
 const finish=()=>{clearTimeout(timer);worker.terminate()};
 const timer=setTimeout(()=>{finish();reject(Error('Local processing timed out. Try a smaller file.'))},180000);
 worker.onerror=()=>{finish();reject(Error('The local qpdf engine could not start. Refresh and try again.'))};
 worker.onmessage=({data})=>{finish();if(data.error){reject(Error(operation==='unlock'?'Unable to unlock: incorrect password, unsupported encryption or damaged PDF.':data.error));return;}
 resolve({name,bytes:new Uint8Array(data.bytes),mime:pdfMime,note:operation==='protect'?'Encrypted using AES-256. Keep your password safe; the protected PDF requires it to open.':operation==='unlock'?'Encryption removed using the supplied password.':data.warning?'Recovered readable PDF structures with warnings. Review every page; missing or corrupt content cannot always be restored.':'PDF structures rewritten successfully. Review the recovered document.'});
 };
 worker.postMessage({operation,password,bytes:input.buffer},[input.buffer]);
 });
}

export async function qpdf(file:File,operation:'protect'|'unlock'|'repair',password:string,progress:(s:string)=>void):Promise<Result>{
 if(operation!=='repair')return executeQpdf(file,operation,password,progress);
 const name=baseName(file.name)+'-repaired';
 try{
  const result=await executeQpdf(file,operation,password,progress);
  const check=await PDFDocument.load(result.bytes,{updateMetadata:false});if(!check.getPageCount())throw Error('No recoverable pages.');return result;
 }catch{
  progress('Rebuilding the PDF object structure locally…');
  try{
   const bytes=await fileBytes(file),doc=await PDFDocument.load(bytes,{updateMetadata:false,throwOnInvalidObject:false});
   const rebuilt=await pdfResult(doc,name,'Recovered PDF object structures with the local parser. Review all pages; damaged content may be incomplete.');
   const check=await PDFDocument.load(rebuilt.bytes,{updateMetadata:false});if(!check.getPageCount())throw Error('No readable pages.');
   const {openRender}=await import('./render');const render=await openRender(rebuilt.bytes);try{for(let n=1;n<=render.numPages;n++){const p=await render.getPage(n);await p.getOperatorList();p.cleanup()}}finally{await render.destroy()}
   return rebuilt;
  }catch{
   progress('Recovering pages that can still be rendered…');
   const {openRender}=await import('./render');const source=await openRender(file),out=await PDFDocument.create();let skipped=0;
   try{for(let n=1;n<=source.numPages;n++){try{await copyRenderedPage(out,source,n,1.5)}catch{skipped++}}}finally{await source.destroy()}
   return pdfResult(out,name,'Recovered visual pages only. '+skipped+' page(s) could not be rendered; interactive content and searchable text are not preserved.');
  }
 }
}

function stripHex(s:string){return s.replace(/\s/g,'')}
export async function certificateSign(file:File,o:Options,progress:(s:string)=>void):Promise<Result>{
 if(o.mode==='verify')return verifyPdf(file);
 if(!o.certificate)throw Error('Choose a PKCS#12 (.p12 or .pfx) signing certificate.');
 if(o.certificate.size>20*1024*1024)throw Error('Certificate files must be under 20 MB.');
 progress('Creating detached digital signature on this device…');
 // These libraries expect Node's Buffer API. Use the browser implementation, not any remote service.
 (globalThis as typeof globalThis & {Buffer:typeof Buffer}).Buffer=Buffer;
 const [{SignPdf},{P12Signer},{pdflibAddPlaceholder}]=await Promise.all([import('@signpdf/signpdf'),import('@signpdf/signer-p12'),import('@signpdf/placeholder-pdf-lib')]);
 const bytes=await fileBytes(file);
 if(/\/ByteRange\s*\[\s*\d+\s+\d+\s+\d+\s+\d+/g.test(Buffer.from(bytes).toString('latin1')))throw Error('This PDF already contains a digital signature. Rewriting it would invalidate existing signatures.');
 const doc=await PDFDocument.load(bytes,{updateMetadata:false});
 if(!doc.getPageCount())throw Error('The PDF has no pages.');
 pdflibAddPlaceholder({pdfDoc:doc,reason:o.text||'Document signed',name:o.title||'Certificate holder',contactInfo:'',location:'',signatureLength:32768,appName:'PDFToolsHub'});
 const saved=await doc.save({useObjectStreams:false,addDefaultPage:false});
 const signer=new P12Signer(Buffer.from(await o.certificate.arrayBuffer()),{passphrase:o.password});
 const signed=await new SignPdf().sign(Buffer.from(saved),signer);
 const check=await verifyPdf(new File([new Uint8Array(signed).buffer],'signed.pdf',{type:pdfMime}));
 if(!new TextDecoder().decode(check.bytes).includes('Cryptographic integrity: VALID'))throw Error('The signature could not be verified locally; no signed file was returned.');
 return {name:baseName(file.name)+'-digitally-signed.pdf',bytes:new Uint8Array(signed),mime:pdfMime,note:'PKCS#7 detached digital signature added with your certificate and checked locally. Certificate trust, identity, revocation and trusted timestamps require independent validation.'};
}

export async function verifyPdf(file:File):Promise<Result>{
 const forge=(await import('node-forge')).default,bytes=Buffer.from(await fileBytes(file)),raw=bytes.toString('latin1');
 const ranges=[...raw.matchAll(/\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g)];
 const report=['PDF digital signature verification','File: '+file.name,'Checks: signed byte coverage, CMS message digest and RSA signature. Certificate trust, revocation, identity and timestamps are not validated.',''];
 if(!ranges.length)return textResult(baseName(file.name)+'-signature-report.txt',report.join('\n')+'No supported detached signatures found.','No supported digital signature found.');
 let validCount=0;
 type Node=Forge.asn1.Asn1;
 const nodes=(n:Node)=>Array.isArray(n.value)?n.value:[];
 const oid=(n:Node)=>forge.asn1.derToOid(n.value as string);
 const mdFor=(id:string)=>{if(id===forge.pki.oids.sha256)return forge.md.sha256.create();if(id===forge.pki.oids.sha384)return forge.md.sha384.create();if(id===forge.pki.oids.sha512)return forge.md.sha512.create();if(id===forge.pki.oids.sha1)return forge.md.sha1.create();throw Error('Unsupported digest algorithm '+id)};
 for(let index=0;index<ranges.length;index++){
  const m=ranges[index],r=m.slice(1).map(Number);report.push('Signature '+(index+1));
  try{
   const [start,len,second,tail]=r;if(r.some(n=>!Number.isSafeInteger(n)||n<0)||start!==0||len>=second||second+tail>bytes.length)throw Error('Invalid PDF byte range.');
   const gap=raw.slice(len,second);if(!/^<\s*[0-9a-f\s]+>$/i.test(gap))throw Error('Byte range does not exclude a valid signature hex string.');
   const der=Buffer.from(stripHex(gap.slice(1,-1)),'hex');
   let header=2,length=der[1];if(length&128){const count=length&127;header+=count;if(count<1||count>4||header>der.length)throw Error('Invalid CMS DER length.');length=0;for(let j=2;j<header;j++)length=length*256+der[j];}
   if(header+length>der.length)throw Error('Truncated CMS signature.');
   const root=forge.asn1.fromDer(der.subarray(0,header+length).toString('binary'));
   const signedData=nodes(nodes(root)[1])[0],parts=nodes(signedData),signerInfos=nodes(parts.at(-1)!);
   if(!signerInfos.length)throw Error('CMS has no signer.');
   const cms=forge.pkcs7.messageFromAsn1(root) as Forge.pkcs7.PkcsSignedData;
   const content=Buffer.concat([bytes.subarray(0,len),bytes.subarray(second,second+tail)]).toString('binary');
   for(const signerNode of signerInfos){
    const s=nodes(signerNode);const digestOid=oid(nodes(s[2])[0]);const attrs=s[3].tagClass===forge.asn1.Class.CONTEXT_SPECIFIC?s[3]:null;
    const algo=nodes(s[attrs?4:3])[0];const signature=s[attrs?5:4].value as string;
    if(![forge.pki.oids.rsaEncryption,forge.pki.oids.sha256WithRSAEncryption,forge.pki.oids.sha384WithRSAEncryption,forge.pki.oids.sha512WithRSAEncryption,forge.pki.oids.sha1WithRSAEncryption].includes(oid(algo)))throw Error('This signature algorithm is not supported by the local verifier.');
    const digest=mdFor(digestOid);digest.update(content);const expected=digest.digest().getBytes();let signedDigest=expected;
    if(attrs){
     const values=nodes(attrs);const mdAttr=values.find(a=>oid(nodes(a)[0])===forge.pki.oids.messageDigest);
     const actual=mdAttr&&nodes(nodes(mdAttr)[1])[0]?.value;if(actual!==expected)throw Error('Message digest mismatch; signed content has changed.');
     const attrDer=forge.asn1.toDer(forge.asn1.create(forge.asn1.Class.UNIVERSAL,forge.asn1.Type.SET,true,values)).getBytes();
     const md=mdFor(digestOid);md.update(attrDer);signedDigest=md.digest().getBytes();
    }
    const serialNode=nodes(s[1])[1],serial=serialNode?forge.util.bytesToHex(serialNode.value as string).replace(/^0+/,''):null;
    const cert=cms.certificates?.find(c=>{if(serial&&c.serialNumber.replace(/^0+/,'').toLowerCase()!==serial.toLowerCase())return false;try{return (c.publicKey as Forge.pki.rsa.PublicKey).verify(signedDigest,signature)}catch{return false}});
    if(!cert)throw Error('RSA digital signature verification failed.');
    report.push('Signer certificate: '+(cert.subject.getField('CN')?.value||cert.serialNumber),'Certificate dates: '+cert.validity.notBefore.toISOString()+' to '+cert.validity.notAfter.toISOString());
   }
   if(second+tail!==bytes.length){report.push('Cryptographic integrity: signed revision valid; later bytes are not covered. Review later revisions.');}
   else{validCount++;report.push('Cryptographic integrity: VALID — entire file covered except the signature value.');}
  }catch(e){report.push('Cryptographic integrity: FAILED or unsupported — '+(e instanceof Error?e.message:String(e)))}
  report.push('');
 }
 return textResult(baseName(file.name)+'-signature-report.txt',report.join('\n'),validCount===ranges.length?'Digital signature integrity verified. Certificate trust was not assessed.':'Some signatures could not be fully verified; review the report.');
}
