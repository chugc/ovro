# Ovro

**Bangla typing, made simple.** Ovro is a modern Bangla phonetic keyboard and writing app for **Windows, Linux, and the web**. Type familiar Banglish such as `ami banglay gan gai` and get **আমি বাংলায় গান গাই** instantly.

## Highlights

- **494,748-word offline Bangla library**, searchable in Bangla or Banglish
- **Live Avro-compatible phonetic typing** with spelling-variant suggestions, such as `porikkha` → **পরীক্ষা**
- **Interactive on-screen keyboard** with Shift, Caps Lock, Bangla digits, and physical-key feedback
- **Bangla / English mode** without losing the current note
- **Local notes** with automatic saving, recent-note navigation, create, rename, and delete
- **Copy and save** Bangla Unicode text as a UTF-8 `.txt` file
- **Native Windows and Linux desktop shell** with application menus and Save As dialog
- **Ovro Anywhere system keyboard**: compact native Windows TSF and Linux IBus input methods for compatible focused apps, with phonetic typing, candidates, autocorrect, and local selection learning
- **Practice mode** and a searchable phonetic guide
- **Light and dark themes**, adjustable editor text size, and optional soft key sounds
- **Installable PWA** with offline assets and bundled fonts
- **Responsive, accessible interface** with keyboard shortcuts and reduced-motion support
- **Private by default**: no account, analytics, backend, or remote text storage

> The web/Electron writing editor is still an app; **Ovro Anywhere** is the separate operating-system input method for typing in compatible focused apps. Install it once and select it as your Windows input method or Linux IBus source. Support depends on each app using the platform's input-method framework; keep another keyboard enabled while testing.

## Desktop apps

Download the current Windows and Linux desktop installers and Ovro Anywhere system-keyboard packages from the [latest Ovro release](https://github.com/chugc/ovro/releases/latest). Stable asset names on the release page are used by the in-app Downloads screen. Windows binaries are not code-signed, so SmartScreen may ask for confirmation before installation.

Ovro uses a secure Electron shell with context isolation, sandboxing, no renderer Node integration, validated asset IPC, and native text-file saving.

### Ovro Anywhere: native Windows typing (experimental)

For the easiest installation on 64-bit Windows, run the stable `Ovro-Anywhere-Setup-Windows-x64.exe` release asset as administrator—no ZIP extraction is needed. The standalone installer is the compact x64 option; the source-complete ZIP supports x86 and x64 Windows. Then select **Ovro Bangla Phonetic** with **Win+Space**. The native TSF input method works across compatible focused Windows applications without copying from the editor. It includes Avro-compatible phonetics, dictionary candidates, autocorrect, and local selection learning.

This is an unsigned integration build. Native core, robustness, end-to-end, and TSF smoke tests run in CI, but the complete live-host matrix (Word, browsers, chat apps, and different Windows versions) still needs validation. Keep another keyboard enabled and test in a disposable document first. Read [`native/windows-ime/OVRO.md`](./native/windows-ime/OVRO.md) for installation, controls, privacy, limitations, and uninstall instructions. Upstream provenance is in [`native/windows-ime/UPSTREAM.md`](./native/windows-ime/UPSTREAM.md).

### Ovro Anywhere: native Linux typing with IBus

Install `Ovro-IBus-Linux-amd64.deb` on Ubuntu, Debian, or Mint (`sudo apt install ./Ovro-IBus-Linux-amd64.deb`), then add **Ovro Bangla** from your desktop's input-source settings and choose it when typing. The x64 tarball can be installed by extracting it at the filesystem root (`sudo tar -xzf Ovro-IBus-Linux-x64.tar.gz -C /`) and restarting IBus. The Linux engine uses the same compact runtime dictionary and Avro layout data as Windows.

IBus supports system-wide typing in applications that integrate with IBus; some desktop environments or apps may need a sign-out/restart. F12 cycles Ovro Phonetic, Direct Bangla, and English. As on Windows, compatibility varies by host application and this integration still needs broad live-app testing.

### Run the desktop app

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run desktop:dev
```

This builds the renderer and opens the desktop app. Notes and preferences persist in the desktop profile on the computer.

### Build Windows

Run on Windows, or use the included GitHub Actions workflow:

```bash
npm run dist:win
```

Output: `release/Ovro-Setup-<version>-Windows-x64.exe` (for the version in `package.json`).

The NSIS installer supports a desktop shortcut, Start Menu shortcut, and an optional custom installation directory.

### Build Linux

Run on Linux, or use the included GitHub Actions workflow:

```bash
npm run dist:linux
```

Outputs:

- `release/Ovro-1.2.1-Linux-x86_64.AppImage`
- `release/Ovro-1.2.1-Linux-amd64.deb`

The `.deb` installs a desktop-menu entry. The AppImage can be run directly after marking it executable:

```bash
chmod +x release/Ovro-1.2.1-Linux-x86_64.AppImage
./release/Ovro-1.2.1-Linux-x86_64.AppImage
```

### Automated Windows + Linux builds

`.github/workflows/desktop-build.yml` runs tests, builds both desktop targets on native Windows and Ubuntu runners, and launches each packaged app to verify native menus, dictionary search and pagination, word insertion, and UTF-8 Save As. Run it manually with **Actions → Build Windows and Linux apps → Run workflow**, or push a `v*` tag. A separate Windows job builds and tests the x86/x64 native IME and packages it as `ovro-windows-ime`. Installers are uploaded as workflow artifacts; open the completed run to download them (GitHub sign-in is required). A `v*` tag run also publishes all five verified packages to GitHub Releases.

For a local smoke test after packaging, run `npm run test:desktop -- release/win-unpacked/Ovro.exe` on Windows or `xvfb-run -a npm run test:desktop -- release/linux-unpacked/ovro` on a Linux build host.

## Web app

```bash
npm install
npm run dev
```

Open the Vite URL printed in the terminal. The server listens on `0.0.0.0:5173`.

Production:

```bash
npm run build
npm run preview
```

The output is in `dist/` and can be hosted on any static web host. Serve it over HTTPS to enable PWA installation and offline support.

## Offline word library

The library merges, validates, normalizes, and deduplicates open word collections from:

- **OpenBangla Keyboard** — GPL-3.0
- **Minhas Kamal’s BengaliDictionary** — GPL-3.0

Desh Keyboard’s proprietary APK data is **not copied**. Source revisions and full attribution are recorded in [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md).

The compressed 2.06 MiB collection loads in a Web Worker, keeping typing responsive. It uses binary prefix lookup, common spelling normalization (`ই/ঈ`, `উ/ঊ`, `স/শ/ষ`, `ন/ণ`), frequency/source ranking, and asynchronous suggestion results. The entire collection is available offline after it has loaded once in the web app; desktop assets are always local.

Regenerate the collection from pinned source revisions:

```bash
npm run dictionary
# Force fresh source downloads (requires GitHub CLI authentication):
npm run dictionary -- --refresh
```

## Tests and checks

```bash
npm test        # phonetic helpers + full dictionary integrity and normalization tests
npm run build   # strict TypeScript check and production build
npm run icons   # regenerate PWA, Windows, and Linux icons
```

## Keyboard shortcuts

| Action | Windows / Linux | macOS |
| --- | --- | --- |
| Focus the editor | `Ctrl + K` | `Cmd + K` |
| Switch Bangla / English | `Ctrl + M` | `Cmd + M` |
| Accept the first suggestion | `Tab` | `Tab` |
| Copy all text | `Ctrl + Enter` | `Cmd + Enter` |
| Save notes immediately | `Ctrl + S` | `Cmd + S` |
| Desktop: new note | `Ctrl + N` | `Cmd + N` |
| Desktop: Save As | `Ctrl + Shift + S` | `Cmd + Shift + S` |
| Desktop: word library | `Ctrl + D` | `Cmd + D` |
| Close a dialog | `Esc` | `Esc` |

On the on-screen keyboard, double-click **Shift** or use **caps** to toggle Caps Lock. Capital letters produce different Avro sounds where appropriate, such as `T → ট`, `D → ড`, and `N → ণ`.

## Project structure

```text
electron/            Secure desktop main process and preload bridge
native/windows-ime/  Ovro Anywhere TSF companion and shared Lekhoni engine
native/linux-ibus/   Ovro Anywhere IBus system input method
src/
  assets/            Compressed 494,748-word collection and metadata
  components/        Keyboard, dictionary, logo, modal, and toggle components
  lib/
    data.ts          Phonetic guide, practice words, and keyboard layout
    phonetic.ts      Conversion options, dictionary extensions, suggestions
    dictionary.*     Worker search and shared normalization
    useWordDictionary.ts
  App.tsx            Editor, notes, practice, guide, settings, desktop/PWA behaviour
public/              PWA manifest, service worker, and icons
scripts/             Reproducible dictionary and icon generators
.github/workflows/   Native Windows and Linux package builds
```

## Technology and privacy

Built with React, TypeScript, Vite, Electron, Lucide icons, fflate, and self-hosted Manrope / Noto Sans Bengali fonts. Phonetic conversion uses [`@subhesadek/avro-phonetic`](https://www.npmjs.com/package/@subhesadek/avro-phonetic) with Ovro dictionary extensions.

Notes and preferences are stored locally. They do not leave the device. Clearing browser site data or the desktop profile will remove them, so save important notes separately.

Licensed under the repository’s GPL-3.0 license. Third-party packages and datasets retain their respective licenses; see [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md).
