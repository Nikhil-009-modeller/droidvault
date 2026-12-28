# DroidVault — Virtual Android Phone & APK Hub

A self-contained HTML, CSS, and JavaScript web app featuring an interactive virtual Android phone paired with a real client-side `.apk` importer, inspector, IndexedDB vault, and downloader.

## Features

- **Import `.apk` / `.xapk` / `.zip` from your device** via drag-and-drop or file picker.
- **Real Client-Side APK Parsing** (`apk-parser.js`, zero external libraries):
  - Reads ZIP Central Directory entries fast using `File.slice()`.
  - Decompresses the app launcher icon (`.png`/`.webp`) and `AndroidManifest.xml` using the browser's native `DecompressionStream('deflate-raw')`.
  - Extracts package name hint, permissions, `classes*.dex` count, native `.so` ABIs (`arm64-v8a`, `armeabi-v7a`, `x86_64`), signing presence (`META-INF`), and real **SHA-256** checksum.
- **Persistent Local Vault & Download**: Imported APKs are stored in **IndexedDB** so they survive page reloads and can be re-downloaded as the original `.apk` file anytime.
- **Interactive Virtual Android Phone**:
  - Realistic hardware frame with punch-hole camera, live clock, Quick Settings shade, brightness slider, lock screen, volume rocker, App Drawer, and Recents switcher.
  - Built-in working mini-apps: **Files**, **Cloud OS**, **Calculator**, **Notes**, **Logcat**, and **Settings** (wallpapers + light/dark phone theme).
- **Optional Cloud Android Stream**: Connect an HTTPS stream URL from **Appetize.io** or a self-hosted **Redroid / Docker-Android** (`ws-scrcpy` / noVNC) server to run native Android APKs live inside the phone screen.

## Important Technical Note

Web browsers cannot natively execute Android `.apk` bytecode (Dalvik / ART) directly on the client without an Android OS runtime backend. DroidVault handles importing, inspecting, storing, and downloading APKs locally in the browser, and includes the **Cloud Stream** slot so you can plug in a real cloud Android emulator when you need live execution.

## How to Run Locally

Open `index.html` in a modern browser, or serve the folder over localhost:

```bash
cd droidvault
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.
