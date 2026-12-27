# PDFToolsHub for Android

This beta packages the same 35 tools and the Mint interface as the website. It uses Android System WebView to run the bundled assets. It needs Android 8.0 or newer and an up-to-date WebView. There is no Internet permission, analytics SDK, account or broad storage access.

## Use

- Open PDFToolsHub and choose a tool to select a document using Android's file picker.
- In a file manager, open a PDF with PDFToolsHub to read it.
- Share a PDF to PDFToolsHub to choose an operation. Share two PDFs to merge, compare or batch process. Three or more PDFs offer merge and batch processing.
- Choose **Save to device** and select a destination. Android's picker can include third-party cloud providers. Choose local storage to keep the result offline.

Android senders must provide readable content URIs with the PDF MIME type and temporary access. The app reads document bytes in memory. Only preferences, favorites and recent tool identifiers are persisted by the UI. Android may discard an unfinished task under memory pressure. Large scans, OCR and conversion jobs can exceed available memory before the app's 200 MB or 60-file input limit. The beta does not manage previously saved output files.

## Build from the repository root

Install Node 22.18+ or 24, a JDK 17 or 21, zip, and Android SDK Platform 35 with Build Tools 35.0.0. Set ANDROID_HOME to the SDK root.

```sh
npm ci
bash android/build.sh
```

The script prepares the local OCR, PDF and WASM assets, runs TypeScript and Vite, and uses Android SDK tools to package, align, sign and verify the APK in android/build. It does not require the Go toolchain for the separate Windows product.

The default local beta key is generated under ~/.android and is intended for development. Do not publish it or use it for a store release. To use a private single-key keystore, supply HUB_KEYSTORE and HUB_PASS through the build environment. Updates must use the same key as the installed version. A build signed with a different key requires uninstalling the previous app, which clears local app preferences.

## Test

Run python tests/android.py after the build with Playwright, Chromium and PyMuPDF installed. Set CHROMIUM_PATH as needed. The test reads the actual APK assets, simulates Android input and output callbacks and checks the generated PDF. For device testing, install the APK and exercise Android Share, Open with and the system picker with local documents.
