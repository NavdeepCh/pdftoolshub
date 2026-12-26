import {Combine, Scissors, Minimize2, RotateCw, LayoutGrid, Layers, ImagePlus, Images, FileText, PenLine, Stamp, Info, ScanEye, Hash, Trash2, Crop} from 'lucide-react';
export const tools = [
 {id:'merge',name:'Merge PDF',desc:'Combine several PDFs into one document.',category:'Organize',icon:Combine,tone:'rose',multiple:true},
 {id:'split',name:'Split PDF',desc:'Separate a PDF into individual pages.',category:'Organize',icon:Scissors,tone:'rose'},
 {id:'compress',name:'Compress PDF',desc:'Reduce file size with adjustable quality.',category:'Optimize',icon:Minimize2,tone:'amber'},
 {id:'rotate',name:'Rotate PDF',desc:'Turn pages to the correct orientation.',category:'Organize',icon:RotateCw,tone:'rose'},
 {id:'organize',name:'Organize pages',desc:'Reorder or keep exactly the pages you need.',category:'Organize',icon:LayoutGrid,tone:'rose'},
 {id:'extract',name:'Extract pages',desc:'Save selected pages as a new PDF.',category:'Organize',icon:Layers,tone:'rose'},
 {id:'delete',name:'Delete pages',desc:'Remove unwanted pages from a document.',category:'Organize',icon:Trash2,tone:'rose'},
 {id:'jpgpdf',name:'Images to PDF',desc:'Turn JPG, PNG and WebP images into a PDF.',category:'Convert',icon:ImagePlus,tone:'blue',multiple:true,image:true},
 {id:'pdfjpg',name:'PDF to JPG',desc:'Export every page as a JPEG image.',category:'Convert',icon:Images,tone:'blue'},
 {id:'pdfpng',name:'PDF to PNG',desc:'Export crisp, lossless page images.',category:'Convert',icon:Images,tone:'blue'},
 {id:'text',name:'Extract text',desc:'Save selectable PDF text as a TXT file.',category:'Convert',icon:FileText,tone:'blue'},
 {id:'sign',name:'Sign PDF',desc:'Type or draw an electronic signature.',category:'Edit',icon:PenLine,tone:'violet'},
 {id:'watermark',name:'Watermark PDF',desc:'Add a custom text watermark to pages.',category:'Edit',icon:Stamp,tone:'violet'},
 {id:'numbers',name:'Page numbers',desc:'Add sequential numbers to your pages.',category:'Edit',icon:Hash,tone:'violet'},
 {id:'crop',name:'Crop PDF',desc:'Trim visible margins from every page.',category:'Edit',icon:Crop,tone:'violet'},
 {id:'metadata',name:'PDF metadata',desc:'View and edit title, author and keywords.',category:'Edit',icon:Info,tone:'violet'},
 {id:'preview',name:'PDF viewer',desc:'Read and inspect a PDF privately.',category:'Read',icon:ScanEye,tone:'teal'}
] as const;
export type Tool = typeof tools[number];
export type ToolId = Tool['id'];
export const categories = ['All tools','Organize','Convert','Edit','Optimize','Read'] as const;
export function parsePages(value:string,total:number,allWhenEmpty=true):number[]{
 if(!value.trim()){if(allWhenEmpty)return Array.from({length:total},(_,i)=>i);throw Error('Enter at least one page number.')}
 const result:number[]=[];
 for(const part of value.split(',')){const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw Error('Use page numbers and ranges, such as 1, 3-5.');const a=Number(m[1]),b=Number(m[2]||m[1]);if(a<1||b<1||a>total||b>total)throw Error('Page numbers must be between 1 and '+total+'.');for(let i=a;;i+=a<=b?1:-1){if(result.length>=10000)throw Error('Too many selected pages.');result.push(i-1);if(i===b)break;}}
 return result;
}
