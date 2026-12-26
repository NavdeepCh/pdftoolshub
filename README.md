# PDFToolsHub

A free, independent, privacy-first PDF utility website. All document processing runs in the browser. There is no backend, login, analytics or document upload.

## Development

Use Node.js 24, npm and Go 1.25.5 or newer.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

The GitHub Actions Pages workflow builds and publishes `dist/` when main is updated. Configure Pages to use GitHub Actions in repository settings.

## Implemented tools

The Maple Sunset dashboard keeps the illustrated header on larger screens. The softened, compact hero makes space for at least three tool rows on typical screens. On phones the header shows a compact local-processing privacy message, search and the tools, with no banner image request in either theme. DM Sans and Fraunces are served locally with their SIL Open Font Licenses in `public/fonts/`.

35 utilities: merge, split, compress, rotate, organize, extract and delete pages, images to PDF (JPEG/PNG/WebP), PDF to JPG/PNG, text extraction, typed/drawn signature, watermark, page numbers, crop, metadata, PDF viewer, PDF to Word/Excel/PowerPoint, Word/Excel/PowerPoint to PDF, OCR, edit text, annotate, redact, protect, unlock, repair, compare, fill forms, certificate-based digital signing and verification, extract embedded images, and batch processing. Search, filters, responsive layout, keyboard navigation and light/dark themes are included. The dashboard opens with collapsed navigation (labeled icon rail on desktop, hidden drawer on phones); it includes favorites and recently opened tools. The three-panel editor includes a file list, paged thumbnails, zoomable preview, source/output preview for PDF results, and tool-specific controls. Multiple outputs are bundled in ZIP files.

- Compression has an adjustable 0–100 strength slider with a live side-by-side comparison of the selected page. At 0 the optimizer preserves visual quality and selectable text; it may not reduce file size. Higher strengths use progressively lower resolution and JPEG quality and remove searchable text, links, forms and cryptographic signatures. The live size estimate is extrapolated from the current page and is not an exact full-document measurement. The original is returned if the final output is not smaller. Preview rendering is debounced and superseded renders are cancelled; the whole document is processed only when requested.
- Electronic signatures are visual annotations, not cryptographic signatures. Any PDF modification can invalidate existing digital signatures. Cropping hides content and is not secure redaction.
- Selectable text extraction is not OCR. The OCR tool recognizes English using a self-hosted language model and creates a searchable text layer. Protected PDFs require the correct password to unlock. Built-in overlay fonts support Latin and common Windows-1252 characters.
- Copying pages may discard document-level elements (e.g., bookmarks, forms, attachments, accessibility structure). Complex documents should be reviewed.
- Input limit: 200 MB / 60 files. Practical limits also depend on browser memory. Rendering output is capped for stability.
- No accounts or subscriptions. The selected theme, grid or list preference, favorite tool IDs and recently opened tool IDs are stored in localStorage. File names and document contents are not stored there. Document bytes are not sent to a backend.
- Built with React, TypeScript, Vite, pdf-lib, PDF.js, fflate and Lucide. The advanced tools additionally use qpdf WASM, Tesseract.js, docx, ExcelJS, PptxGenJS, node-forge and signpdf. All engine binaries, OCR workers and language models are served from the website itself; no third-party service processes documents.

## Advanced tool behavior and limitations

- PDF to Word reconstructs editable text in reading order, with images for scanned pages. PDF to Excel infers tabular columns and simple numeric values. PDF to PowerPoint makes visual page-image slides (not editable shapes).
- Word/Excel/PowerPoint to PDF accept modern DOCX/XLSX/PPTX. The browser renderer handles basic text, embedded raster images, tables and shapes; exact Microsoft Office fidelity, charts, complex styling, print settings, animations, legacy files and formula recalculation are not guaranteed.
- OCR supports English scans and renders each original page with a searchable text layer. Recognition can be imperfect. Image-based output flattens interactive content.
- Edit PDF text finds exact case-sensitive matches within selectable text runs. Modified pages are rebuilt visually; replacement text is searchable where supported. It is not a general-purpose original PDF layout editor.
- Annotate supports highlight, a visible comment or freehand drawing in a selected percentage-based page region. Annotations are visual overlays.
- Redaction masks the chosen region before rebuilding every page from pixels. Original PDF objects, hidden text, attachments and metadata are not copied. All text and links become flattened. Review the preview region and output before distributing it.
- Protect uses AES-256; unlock requires the document password. Repair attempts qpdf structural recovery, then local object reconstruction or visual page recovery. Unrecoverable content is not fabricated.
- Compare reports selectable text and sampled rendered-page differences. It is not a pixel-perfect or forensic equality guarantee.
- Interactive AcroForm text, checkboxes, radio buttons and choices can be filled; optional flattening is available. XFA and complex custom form appearances are not supported.
- Digital signatures use an RSA PKCS#12 (.p12/.pfx) key bundle to create a detached CMS signature. Local verification checks signed byte coverage, the CMS digest and supported RSA signatures. It does not establish signer identity, certificate chain trust, revocation or timestamp validity. Existing signatures are not overwritten.
- Embedded image extraction outputs supported decoded raster images as PNG; vector drawings, some masks and unsupported image encodings are not included.
- Batch processing applies a selected operation independently to each input and bundles real outputs with an individual status report.
- A strict Content Security Policy prevents external connections and script loads. Static assets may be fetched from the same site, including the OCR engine/model on first use. This is local processing, not a guarantee of full offline installation.

## Testing

`npm run build` checks types and bundles production assets. The end-to-end test in `tests/smoke.py` uses Python Playwright, Pillow, PyMuPDF and pypdf. Install those dependencies and Chromium; start `npm run preview -- --host 127.0.0.1` then run `python tests/smoke.py`. The additional `tests/phase2.py` suite requires python-docx, openpyxl, python-pptx and cryptography; it tests all 18 advanced tools using synthetic inputs, validates real document outputs, and blocks external and non-GET network requests.

Run `python tests/compression.py` against the preview server for slider, real JPEG preview, lossless and lossy export, page switching, mobile layout, original-file fallback and no-upload regression checks.

Dependency licenses are retained in their packages; no license is granted for original project code by this README.

## Standalone tools and Windows beta

Use Node 24 and Go 1.25.5+ for a production build. The postbuild step generates each tool's HTML page (for example, merge-pdf.html), assembles the local app, cross-compiles the Windows x64 installer and writes desktop.html and its download checksum. The legacy hash routes remain supported. Use the production preview for the download page. Set GO to the path of the Go compiler if it is not on PATH.

The unsigned Windows beta uses Edge app mode and runs only on loopback with an unguessable session path. It needs no remote PDF service. The launcher closes after five idle minutes without a window heartbeat. Explorer uses the classic per-user PDF submenu, which may be under Show more options on Windows 11. Four shortcuts are ranked by successful actions and the last three distinct eligible actions are flagged. Merge, compress and batch remain accessible. Office and image imports are available through the dashboard. Temporary selection queues under LocalAppData briefly store paths for grouping Explorer invocations. Select files from the same operation together and check file order before merging. Explorer may limit large selections or split them into multiple launches. Use Add files in that case. The persisted usage log stores tool IDs and counts only. Close the app before removing it via Settings > Apps.

After building, run go test from desktop/ and run tests/desktop.py with a production preview server on 127.0.0.1:4197 and Go on PATH. Verify the actual install, Start entry, menu order, multi-selection and removal on Windows before promoting the beta. The portable integration test exercises the local bridge, not Explorer itself.
