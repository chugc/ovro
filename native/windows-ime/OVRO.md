# Ovro Anywhere for Windows

A compact, offline **native TSF Bangla phonetic companion** for Ovro, built from the Lekhoni engine. It adds Bangla typing directly to compatible Windows applications instead of requiring text to be copied from the Ovro editor.

> **Experimental integration build:** native core, robustness, end-to-end, and TSF smoke tests run in CI. The complete live-host application matrix has not been validated. Keep another keyboard enabled and test the companion in a disposable document first. The binaries are unsigned.

## Install

**Recommended on 64-bit Windows:** download and run `Ovro-Anywhere-Setup-1.2.1-Windows-x64.exe` and approve the administrator prompt. No ZIP extraction is needed; the single file includes both application architectures, documentation, licenses, and source-form data.

**ZIP alternative:** extract the entire ZIP, then run its `Ovro-Anywhere-Setup.exe`. Do not run that setup without its adjacent `bin` directories and license/source files. This route is required for 32-bit Windows; the package also includes `install.ps1` and `uninstall.ps1` for scripted installation.

After installation, press **Win+Space** and choose **Ovro Bangla Phonetic**. If it is not visible immediately, sign out of Windows and sign in again. Both x64 and x86 applications are supported on 64-bit Windows.

## Type

- `ami banglay gan gai.` → `আমি বাংলায় গান গাই।`
- `bangla` → `বাংলা`
- `Dhaka` → `ঢাকা`
- `swopno` → `স্বপ্ন`

The candidate card offers up to **24 deterministic suggestions**, eight per page. Use **Down/Up** or **Tab/Shift+Tab** to move through candidates, **PageDown/PageUp** for more choices, and **1–8** to commit a visible row. **F12** commits the main/selected word without adding a space or line break; **Space/Enter** retain their usual behavior. Use **Backspace** to edit, **Ctrl+Backspace** to clear the word, and **Esc** to cancel the active composition. See `LEKHONI-README.md` for the upstream engine's complete controls and technical documentation.

## Privacy and size

The text service runs in the Windows TSF host; it has no persistent background EXE, network client, telemetry, or cloud suggestions. Dictionary and layout data are local. Candidate choices are learned locally under `%LOCALAPPDATA%\OvroIME\selections.dat`.

This compact package omits the large trigram corpus. Static suggestions, dictionary candidates, autocorrect, and selection learning remain; trigram-based next-word prediction is not included.

## Uninstall

Use **Settings → Apps → Ovro Bangla Phonetic IME**, or run the installed setup with `--uninstall`. Sign out and back in to refresh the language list. Files loaded by running applications may be cleaned at the next sign-in.

## Source and attribution

The native engine is Lekhoni by its upstream contributors, integrated at revision `7431dd7af636064a61b886b161edb14f44c4015b`. See `UPSTREAM.md`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `third-party-licenses/`, and the included source-form TSVs. Ovro's integration source is available from https://github.com/chugc/ovro .
