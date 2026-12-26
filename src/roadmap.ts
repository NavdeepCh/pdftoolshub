import {FileText,FileSpreadsheet,Presentation,ScanText,PenLine,Shield,LockKeyhole,LockKeyholeOpen,Wrench,FileDiff,ClipboardList,FileCheck,Images,Highlighter,Layers} from 'lucide-react';

export const roadmap = [
 {id:'pdfword',name:'PDF to Word',desc:'Reconstruct editable Word documents.',icon:FileText,category:'Convert',tone:'blue'},
 {id:'wordpdf',name:'Word to PDF',desc:'Render Word documents as PDFs.',icon:FileText,category:'Convert',tone:'blue'},
 {id:'pdfexcel',name:'PDF to Excel',desc:'Extract tables into spreadsheets.',icon:FileSpreadsheet,category:'Convert',tone:'teal'},
 {id:'excelpdf',name:'Excel to PDF',desc:'Export spreadsheets to PDF.',icon:FileSpreadsheet,category:'Convert',tone:'teal'},
 {id:'pdfppt',name:'PDF to PowerPoint',desc:'Convert pages into presentations.',icon:Presentation,category:'Convert',tone:'amber'},
 {id:'pptpdf',name:'PowerPoint to PDF',desc:'Convert presentations into PDF.',icon:Presentation,category:'Convert',tone:'amber'},
 {id:'ocr',name:'OCR PDF',desc:'Recognize text in scanned documents.',icon:ScanText,category:'Convert',tone:'blue'},
 {id:'edittext',name:'Edit PDF text',desc:'Change existing document content.',icon:PenLine,category:'Edit',tone:'violet'},
 {id:'annotate',name:'Annotate PDF',desc:'Highlight, comment and draw.',icon:Highlighter,category:'Edit',tone:'violet'},
 {id:'redact',name:'Redact PDF',desc:'Permanently remove sensitive content.',icon:Shield,category:'Edit',tone:'rose'},
 {id:'protect',name:'Protect PDF',desc:'Add password-based encryption.',icon:LockKeyhole,category:'Security',tone:'teal'},
 {id:'unlock',name:'Unlock PDF',desc:'Remove protection with the correct password.',icon:LockKeyholeOpen,category:'Security',tone:'teal'},
 {id:'repair',name:'Repair PDF',desc:'Recover readable content from damaged files.',icon:Wrench,category:'Optimize',tone:'amber'},
 {id:'compare',name:'Compare PDFs',desc:'Identify differences between documents.',icon:FileDiff,category:'Read',tone:'teal'},
 {id:'forms',name:'Fill PDF forms',desc:'Complete interactive form fields.',icon:ClipboardList,category:'Edit',tone:'violet'},
 {id:'certsign',name:'Digital signatures',desc:'Certificate-based signing and verification.',icon:FileCheck,category:'Security',tone:'teal'},
 {id:'extractimages',name:'Extract PDF images',desc:'Save embedded images individually.',icon:Images,category:'Convert',tone:'blue'},
 {id:'batch',name:'Batch processing',desc:'Run the same operation on several files.',icon:Layers,category:'Optimize',tone:'amber'},
] as const;
