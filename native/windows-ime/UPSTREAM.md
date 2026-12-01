# Native engine provenance

Ovro Anywhere's Windows text service is an integration of **Lekhoni**, an offline Bangla phonetic Text Services Framework (TSF) input method.

- Upstream: https://github.com/muhiminulhasan/lekhoni
- Imported revision: `7431dd7af636064a61b886b161edb14f44c4015b`
- Imported: 2026-12-01
- Upstream code license: MIT; dictionary, layout, phrase, and other data retain the separate licenses documented in `LICENSE`, `data/README.md`, and `THIRD_PARTY_NOTICES.md`.
- Original documentation is preserved in `README.md`, `docs/`, and `RELEASE_CHECKLIST.md`.

## Ovro integration changes

- New COM class, language profile, display-attribute, and candidate-element GUIDs allow side-by-side installation with upstream Lekhoni.
- User-facing profile, installer, candidate UI, product metadata, installation paths, and selection-memory paths use the Ovro name.
- The Ovro icon replaces the upstream application icon.
- Packages use the Ovro Anywhere name and the Ovro release version.
- An NSIS single-file wrapper embeds the native setup, both architectures, notices, and source-form data; the upstream setup accepts `--no-pause` so the wrapper can own the completion UI.
- Internal project and binary filenames such as `LekhoniIME.dll` are deliberately retained to avoid untested build-system changes; they do not remove or replace upstream attribution.

## Data omitted from this compact integration

The upstream precompiled merged dictionary is omitted because the build reproducibly compiles `data/source/imported-core.tsv` instead. The large trigram prediction image and its Wikipedia corpus are omitted. As a result, context-aware trigram next-word prediction is disabled; phonetic conversion, dictionary completion, curated phrases/autocorrect, static next-word hints, and local selection learning remain available.

See `THIRD_PARTY_NOTICES.md` and the source-form TSV files included in release packages for the complete upstream data lineage.
