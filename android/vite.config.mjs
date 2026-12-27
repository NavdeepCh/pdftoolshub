import {defineConfig} from 'vite';

// Keep PDF.js and its worker on the same compatibility build. Older Android
// WebViews lack Promise.withResolvers even when the OS supports the app.
export default defineConfig({
  base:'./',
  build:{target:'chrome105'},
  resolve:{alias:[
    {find:/^pdfjs-dist$/, replacement:'pdfjs-dist/legacy/build/pdf.mjs'},
    {find:/^pdfjs-dist\/build\//, replacement:'pdfjs-dist/legacy/build/'},
  ]},
});
