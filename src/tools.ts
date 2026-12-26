import {Combine, Scissors, Minimize2, RotateCw, LayoutGrid, Layers, ImagePlus, Images, FileText, PenLine, Stamp, Info, ScanEye, Hash, Trash2, Crop, FileSpreadsheet, Presentation, ScanText, Shield, LockKeyhole, LockKeyholeOpen, Wrench, FileDiff, ClipboardList, FileCheck, Highlighter} from 'lucide-react';
export const tools = [
 {id:'merge',name:'Merge PDF',desc:'Combine PDFs into one file.',category:'Organize',icon:Combine,tone:'rose',multiple:true},
 {id:'split',name:'Split PDF',desc:'Save each page as its own PDF.',category:'Organize',icon:Scissors,tone:'rose'},
 {id:'compress',name:'Compress PDF',desc:'Reduce file size with adjustable quality.',category:'Optimize',icon:Minimize2,tone:'amber'},
 {id:'rotate',name:'Rotate PDF',desc:'Turn pages to the correct orientation.',category:'Organize',icon:RotateCw,tone:'rose'},
 {id:'organize',name:'Organize pages',desc:'Reorder or remove pages.',category:'Organize',icon:LayoutGrid,tone:'rose'},
 {id:'extract',name:'Extract pages',desc:'Save selected pages as a new PDF.',category:'Organize',icon:Layers,tone:'rose'},
 {id:'delete',name:'Delete pages',desc:'Remove unwanted pages.',category:'Organize',icon:Trash2,tone:'rose'},
 {id:'jpgpdf',name:'Images to PDF',desc:'Convert JPG, PNG or WebP to PDF.',category:'Convert',icon:ImagePlus,tone:'blue',multiple:true,image:true},
 {id:'pdfjpg',name:'PDF to JPG',desc:'Export every page as a JPEG image.',category:'Convert',icon:Images,tone:'blue'},
 {id:'pdfpng',name:'PDF to PNG',desc:'Export crisp, lossless page images.',category:'Convert',icon:Images,tone:'blue'},
 {id:'text',name:'Extract text',desc:'Save selectable PDF text as a TXT file.',category:'Convert',icon:FileText,tone:'blue'},
 {id:'sign',name:'Sign PDF',desc:'Type or draw an electronic signature.',category:'Edit',icon:PenLine,tone:'violet'},
 {id:'watermark',name:'Watermark PDF',desc:'Add a custom text watermark to pages.',category:'Edit',icon:Stamp,tone:'violet'},
 {id:'numbers',name:'Page numbers',desc:'Add sequential numbers to your pages.',category:'Edit',icon:Hash,tone:'violet'},
 {id:'crop',name:'Crop PDF',desc:'Trim visible margins from every page.',category:'Edit',icon:Crop,tone:'violet'},
 {id:'metadata',name:'PDF metadata',desc:'View and edit title, author and keywords.',category:'Edit',icon:Info,tone:'violet'},
 {id:'preview',name:'PDF viewer',desc:'Read and inspect a PDF privately.',category:'Read',icon:ScanEye,tone:'teal'},
 {id:'pdfword',name:'PDF to Word',desc:'Reconstruct editable text in a Word document.',icon:FileText,category:'Convert',tone:'blue'},
 {id:'wordpdf',name:'Word to PDF',desc:'Render DOCX documents as PDFs.',icon:FileText,category:'Convert',tone:'blue'},
 {id:'pdfexcel',name:'PDF to Excel',desc:'Extract tables into spreadsheets.',icon:FileSpreadsheet,category:'Convert',tone:'teal'},
 {id:'excelpdf',name:'Excel to PDF',desc:'Export XLSX worksheets to PDF.',icon:FileSpreadsheet,category:'Convert',tone:'teal'},
 {id:'pdfppt',name:'PDF to PowerPoint',desc:'Convert PDF pages into visual slides.',icon:Presentation,category:'Convert',tone:'amber'},
 {id:'pptpdf',name:'PowerPoint to PDF',desc:'Render PPTX presentations as PDFs.',icon:Presentation,category:'Convert',tone:'amber'},
 {id:'ocr',name:'OCR PDF',desc:'Make scanned English PDFs searchable.',icon:ScanText,category:'Convert',tone:'blue'},
 {id:'edittext',name:'Edit PDF text',desc:'Find and replace selectable text.',icon:PenLine,category:'Edit',tone:'violet'},
 {id:'annotate',name:'Annotate PDF',desc:'Highlight, comment and draw.',icon:Highlighter,category:'Edit',tone:'violet'},
 {id:'redact',name:'Redact PDF',desc:'Permanently remove sensitive content.',icon:Shield,category:'Edit',tone:'rose'},
 {id:'protect',name:'Protect PDF',desc:'Add password-based encryption.',icon:LockKeyhole,category:'Security',tone:'teal'},
 {id:'unlock',name:'Unlock PDF',desc:'Remove protection with the correct password.',icon:LockKeyholeOpen,category:'Security',tone:'teal'},
 {id:'repair',name:'Repair PDF',desc:'Recover readable content from damaged files.',icon:Wrench,category:'Optimize',tone:'amber'},
 {id:'compare',multiple:true,name:'Compare PDFs',desc:'Identify differences between documents.',icon:FileDiff,category:'Read',tone:'teal'},
 {id:'forms',name:'Fill PDF forms',desc:'Complete interactive form fields.',icon:ClipboardList,category:'Edit',tone:'violet'},
 {id:'certsign',name:'Digital signatures',desc:'Sign with a certificate or verify PDF signatures.',icon:FileCheck,category:'Security',tone:'teal'},
 {id:'extractimages',name:'Extract PDF images',desc:'Save embedded images individually.',icon:Images,category:'Convert',tone:'blue'},
 {id:'batch',multiple:true,name:'Batch processing',desc:'Run the same operation on several files.',icon:Layers,category:'Optimize',tone:'amber'},
] as const;
export type Tool = typeof tools[number];
export type ToolId = Tool['id'];
export const categories = ['All tools','Organize','Convert','Edit','Optimize','Read','Security'] as const;
export function parsePages(value:string,total:number,allWhenEmpty=true):number[]{
 if(!value.trim()){if(allWhenEmpty)return Array.from({length:total},(_,i)=>i);throw Error('Enter at least one page number.')}
 const result:number[]=[];
 for(const part of value.split(',')){const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw Error('Use page numbers and ranges, such as 1, 3-5.');const a=Number(m[1]),b=Number(m[2]||m[1]);if(a<1||b<1||a>total||b>total)throw Error('Page numbers must be between 1 and '+total+'.');for(let i=a;;i+=a<=b?1:-1){if(result.length>=10000)throw Error('Too many selected pages.');result.push(i-1);if(i===b)break;}}
 return result;
}
