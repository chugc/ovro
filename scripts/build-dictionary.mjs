import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BANGLISH_DICTIONARY, toBangla } from '@subhesadek/avro-phonetic';
import { gzipSync } from 'fflate';

const ROOT = process.cwd();
const CACHE = path.join(ROOT, '.cache', 'dictionary-sources');
const OUTPUT = path.join(ROOT, 'src', 'assets');
const refresh = process.argv.includes('--refresh');
const revisions = {
  'OpenBangla/OpenBangla-Keyboard': 'ad7eb41f37744a161e5378223c4b123629c90571',
  'MinhasKamal/BengaliDictionary': 'a617dafcf0f2d00561147d4df7397b8b6d8f432c',
};

const sources = [
  { id: 'openbangla', repo: 'OpenBangla/OpenBangla-Keyboard', file: 'data/dictionary.json', weight: 6 },
  { id: 'words-439', repo: 'MinhasKamal/BengaliDictionary', file: 'BengaliWordList_439.txt', weight: 1 },
  { id: 'words-112', repo: 'MinhasKamal/BengaliDictionary', file: 'BengaliWordList_112.txt', weight: 14 },
  { id: 'words-48', repo: 'MinhasKamal/BengaliDictionary', file: 'BengaliWordList_48.txt', weight: 22 },
  { id: 'words-40', repo: 'MinhasKamal/BengaliDictionary', file: 'BengaliWordList_40.txt', weight: 32 },
  { id: 'autocorrect', repo: 'OpenBangla/OpenBangla-Keyboard', file: 'data/autocorrect.json', weight: 0 },
  { id: 'frequency', repo: 'MinhasKamal/BengaliDictionary', file: 'BengaliPhoneticWordFrequency_164.txt', weight: 0 },
];

function normalizeForSearch(value) {
  return value.normalize('NFC')
    .replaceAll('\u200c', '')
    .replaceAll('ী', 'ি')
    .replaceAll('ঈ', 'ই')
    .replaceAll('ূ', 'ু')
    .replaceAll('ঊ', 'উ')
    .replace(/[শষ]/g, 'স')
    .replaceAll('ণ', 'ন')
    .replaceAll('য়', 'য');
}

async function download(source) {
  const destination = path.join(CACHE, source.id);
  if (!refresh && existsSync(destination)) return destination;
  console.log(`Downloading ${source.repo}/${source.file}`);
  const content = execFileSync('gh', [
    'api',
    '-H', 'Accept: application/vnd.github.raw+json',
    `repos/${source.repo}/contents/${source.file}?ref=${revisions[source.repo]}`,
  ], { maxBuffer: 40 * 1024 * 1024 });
  await writeFile(destination, content);
  return destination;
}

await mkdir(CACHE, { recursive: true });
await mkdir(OUTPUT, { recursive: true });
const files = new Map();
for (const source of sources) files.set(source.id, await download(source));

const words = new Map();
const validWord = /^[\u0980-\u09FF\u200C\u200D]+$/u;
let rejected = 0;

function addWord(rawWord, weight) {
  const word = rawWord.replace(/^\uFEFF/, '').trim().normalize('NFC');
  if (!validWord.test(word) || word.includes('�') || Array.from(word).length > 60) {
    rejected += 1;
    return;
  }
  const previous = words.get(word);
  if (previous) previous.weight += weight;
  else words.set(word, { word, weight, frequency: 0 });
}

for (const source of sources.filter((item) => item.weight > 0)) {
  const content = await readFile(files.get(source.id), 'utf8');
  let count = 0;
  if (source.id === 'openbangla') {
    const groups = JSON.parse(content);
    for (const group of Object.values(groups)) {
      if (!Array.isArray(group)) continue;
      for (const word of group) {
        addWord(String(word), source.weight);
        count += 1;
      }
    }
  } else {
    for (const line of content.split(/\r?\n/)) {
      if (!line.trim()) continue;
      addWord(line, source.weight);
      count += 1;
    }
  }
  console.log(`${source.id}: ${count.toLocaleString()} source entries`);
}

for (const word of Object.values(BANGLISH_DICTIONARY)) addWord(word, 250);

const autocorrect = JSON.parse(await readFile(files.get('autocorrect'), 'utf8'));
const phoneticDictionary = { ...BANGLISH_DICTIONARY };
for (const [roman, bangla] of Object.entries(autocorrect)) {
  if (/^[A-Za-z.]+$/.test(roman) && validWord.test(bangla)) phoneticDictionary[roman] = bangla;
}

const frequencies = new Map();
const frequencyText = await readFile(files.get('frequency'), 'utf8');
for (const line of frequencyText.split(/\r?\n/)) {
  const [roman, rawFrequency] = line.split('\t');
  const frequency = Number(rawFrequency);
  if (!roman || !Number.isFinite(frequency)) continue;
  try {
    const bangla = toBangla(roman, { dictionary: phoneticDictionary });
    const normalized = normalizeForSearch(bangla);
    frequencies.set(normalized, Math.max(frequencies.get(normalized) ?? 0, frequency));
  } catch {
    // Unusual corpus tokens simply do not contribute a frequency score.
  }
}

const entries = [];
for (const entry of words.values()) {
  entry.frequency = frequencies.get(normalizeForSearch(entry.word)) ?? 0;
  entries.push({ ...entry, normalized: normalizeForSearch(entry.word) });
}
entries.sort((a, b) => (
  a.normalized < b.normalized ? -1 : a.normalized > b.normalized ? 1 : a.word < b.word ? -1 : a.word > b.word ? 1 : 0
));

const text = `${entries.map((entry) => `${entry.word}\t${entry.weight}\t${entry.frequency}`).join('\n')}\n`;
const compressed = gzipSync(Buffer.from(text), { level: 9 });
await writeFile(path.join(OUTPUT, 'ovro-words.txt.gz'), compressed);
const metadata = {
  format: 1,
  words: entries.length,
  bytes: compressed.byteLength,
  generatedAt: new Date().toISOString(),
  sources: [
    `OpenBangla/OpenBangla-Keyboard (GPL-3.0, ${revisions['OpenBangla/OpenBangla-Keyboard']})`,
    `MinhasKamal/BengaliDictionary (GPL-3.0, ${revisions['MinhasKamal/BengaliDictionary']})`,
  ],
};
await writeFile(path.join(OUTPUT, 'ovro-words.meta.json'), `${JSON.stringify(metadata, null, 2)}\n`);

console.log(`\nBuilt ${entries.length.toLocaleString()} unique Bangla words`);
console.log(`Rejected ${rejected.toLocaleString()} invalid or empty entries`);
console.log(`Compressed dictionary: ${(compressed.byteLength / 1024 / 1024).toFixed(2)} MiB`);
console.log(`Output: src/assets/ovro-words.txt.gz`);
