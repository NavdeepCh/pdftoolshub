# PDFToolsHub

A free, independent, privacy-first PDF utility website. All document processing runs in the browser. There is no backend, login, analytics or document upload.

## Development

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

The GitHub Actions Pages workflow builds and publishes `dist/` when main is updated. Configure Pages to use GitHub Actions in repository settings.

## Phase 1

The Maple Sunset dashboard keeps the illustrated header on larger screens. The softened, compact hero makes space for at least three tool rows on typical screens. On phones the header shows a compact local-processing privacy message, search and the tools, with no banner image request in either theme. DM Sans and Fraunces are served locally with their SIL Open Font Licenses in `public/fonts/`.

17 utilities: merge, split, compress, rotate, organize, extract and delete pages, images to PDF (JPEG/PNG/WebP), PDF to JPG/PNG, text extraction, typed/drawn signature, watermark, page numbers, crop, metadata, and PDF viewer. Search, filters, responsive layout, keyboard navigation and light/dark themes are included. The dashboard opens with collapsed navigation (labeled icon rail on desktop, hidden drawer on phones); it includes favorites and recently opened tools. The three-panel editor includes a file list, paged thumbnails, zoomable preview, source/output preview for PDF results, and tool-specific controls. The 18 upcoming tools are shown as clearly unavailable “In progress” roadmap cards. Multiple outputs are bundled in ZIP files.

- Lossless optimization may not reduce file size. Image-based compression removes searchable text, links, forms and cryptographic signatures. The original is returned if compression would increase size.
- Electronic signatures are visual annotations, not cryptographic signatures. Any PDF modification can invalidate existing digital signatures. Cropping hides content and is not secure redaction.
- Selectable text extraction is not OCR. Protected PDFs require an unlocked copy. Built-in overlay fonts support Latin and common Windows-1252 characters.
- Copying pages may discard document-level elements (e.g., bookmarks, forms, attachments, accessibility structure). Complex documents should be reviewed.
- Input limit: 200 MB / 60 files. Practical limits also depend on browser memory. Rendering output is capped for stability.
- No accounts or subscriptions. The selected theme, grid or list preference, favorite tool IDs and recently opened tool IDs are stored in localStorage. File names and document contents are not stored there. Document bytes are not sent to a backend.
- Built with React, TypeScript, Vite, pdf-lib, PDF.js, fflate and Lucide. Phase 1 uses established open-source browser libraries; a custom document engine is a future phase.

## Testing

`npm run build` checks types and bundles production assets. The end-to-end test in `tests/smoke.py` uses Python Playwright, Pillow, PyMuPDF and pypdf. Install those dependencies and Chromium; start `npm run preview -- --host 127.0.0.1` then run `python tests/smoke.py`.

Dependency licenses are retained in their packages; no license is granted for original project code by this README.
