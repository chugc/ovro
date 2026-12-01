# Third-party notices

## Bangla word collections

Ovro's generated `src/assets/ovro-words.txt.gz` collection contains **494,748 unique Bangla words**. It is derived from the following GPL-3.0-licensed open datasets. No proprietary Desh Keyboard data, APK resources, or word lists are included.

### OpenBangla Keyboard

- Project: **OpenBangla Keyboard**
- Repository: https://github.com/OpenBangla/OpenBangla-Keyboard
- License: **GNU General Public License v3.0**
- Revision: `ad7eb41f37744a161e5378223c4b123629c90571`
- Files used:
  - `data/dictionary.json`
  - `data/autocorrect.json`
- Copyright: OpenBangla Keyboard contributors

### BengaliDictionary

- Project: **BengaliDictionary — A Large Collection of Bengali Words & Translations**
- Author: **Minhas Kamal**
- Repository: https://github.com/MinhasKamal/BengaliDictionary
- License: **GNU General Public License v3.0**
- Revision: `a617dafcf0f2d00561147d4df7397b8b6d8f432c`
- Files used:
  - `BengaliWordList_439.txt`
  - `BengaliWordList_112.txt`
  - `BengaliWordList_48.txt`
  - `BengaliWordList_40.txt`
  - `BengaliPhoneticWordFrequency_164.txt`

The combined collection is distributed under GPL-3.0, consistently with Ovro's repository license. `scripts/build-dictionary.mjs` documents and reproduces the complete transformation: validation, NFC normalization, deduplication, source weighting, approximate frequency assignment, normalized sorting, and gzip compression. Source downloads are pinned to the revisions above.

## Phonetic engine

- Package: `@subhesadek/avro-phonetic`
- Project: https://github.com/SubheSadek/avro-phonetic
- License: **MPL-2.0**
- Ovro adds a small custom dictionary and suggestion interface while retaining the package license.

## Ovro Anywhere native Windows engine

- Project: **Lekhoni — Bangla phonetic IME for Windows**
- Repository: https://github.com/muhiminulhasan/lekhoni
- Imported revision: `7431dd7af636064a61b886b161edb14f44c4015b`
- Integrated at: `native/windows-ime/`
- Source license: **MIT**, with separate upstream licenses for dictionary, layout, phrase, and other data
- Ovro integration: new COM/profile identities, Ovro product names and icon, separate installation and local-learning paths, compact package metadata

The native companion's dictionary is a separate Lekhoni corpus, not the 494,748-word Ovro editor collection. Its large trigram prediction data and corresponding Wikipedia corpus are omitted; dictionary candidates, curated phrases/autocorrect, static hints, and local selection learning remain. Internal `Lekhoni*` filenames are retained without removing attribution.

The upstream `LICENSE`, `THIRD_PARTY_NOTICES.md`, `data/README.md`, source-form TSVs, and `third-party-licenses/` are preserved in that directory and included in release packages. See `native/windows-ime/UPSTREAM.md` for the exact integration and omissions. Native packages inherit the upstream data licenses, including GPL-2.0-or-later and MPL-2.0 portions; Ovro's GPL-3.0-only application license does not replace them.

## Fonts

- **Manrope**, distributed through `@fontsource-variable/manrope` under the SIL Open Font License 1.1.
- **Noto Sans Bengali**, distributed through `@fontsource-variable/noto-sans-bengali` under the SIL Open Font License 1.1.

## Interface icons

- **Lucide**, through `lucide-react`, under the ISC license.

All npm dependencies retain their respective licenses. Electron and electron-builder are development/distribution tools; their inclusion does not change the licenses of the Bangla datasets or Ovro source code.
