# Ovro Anywhere for Linux (IBus)

Ovro's Linux input method is a native IBus engine backed by the shared Lekhoni core. Install it once, select **Ovro Bangla** as the desktop input source, and type in any focused app that supports IBus. It does not need the Ovro editor open.

## Install the release package

On Ubuntu, Debian, or Mint (amd64):

```sh
sudo apt install ./Ovro-IBus-Linux-amd64.deb
```

For other x64 Linux distributions, extract the release archive into `/` and restart IBus:

```sh
sudo tar -xzf Ovro-IBus-Linux-x64.tar.gz -C /
ibus restart
```

Then add **Ovro Bangla** in the desktop's input-source settings. The system-wide input method uses `F12` to cycle Ovro Phonetic, Direct Bangla, and English. Candidate selection uses Up/Down, PageUp/PageDown, and number keys. Your selected candidate is learned locally. When focus leaves an app, composition and word context are cleared so text from one field cannot influence another field's predictions.

## Host compatibility

IBus only receives keystrokes from applications and desktop sessions integrated with IBus. Most GTK apps work directly; some Qt, Electron, sandboxed, remote-desktop, or Wayland combinations need IBus environment integration or a session restart. Test in a disposable document first and keep another input method enabled. This package is not a Linux kernel driver and does not intercept keys from applications that bypass the desktop input-method framework.

## Build

On Debian/Ubuntu, install `build-essential`, `pkg-config`, `libibus-1.0-dev`, and `libglib2.0-dev`, then run:

```sh
make
```

Release builds use the Windows native-core job to compile the shared compact `LekhoniCore.bgk` and phrase data, then package only runtime files plus required license notices and corresponding source. Avro layout data is loaded from `/usr/share/ovro-ibus/AvroLayout.dat`; if it is absent, the built-in transliterator remains available with reduced Avro-layout fidelity.

The Ovro application is GPL-3.0-only; the integrated Lekhoni core retains its MIT license, and third-party dictionary/layout data retain their upstream licenses. Package source and attribution are installed under `/usr/share/doc/ovro-ibus/`.
