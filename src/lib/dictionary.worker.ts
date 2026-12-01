/// <reference lib="webworker" />

import { gunzipSync, strFromU8 } from 'fflate';
import { normalizeBangla } from './dictionary';

interface Entry {
  word: string;
  normalized: string;
  weight: number;
  frequency: number;
  score: number;
}

interface ScoredEntry extends Entry {
  rank: number;
}

let entries: Entry[] = [];
let commonWords: string[] = [];

function compareEntries(a: ScoredEntry, b: ScoredEntry) {
  return a.rank - b.rank || a.normalized.localeCompare(b.normalized) || a.word.localeCompare(b.word);
}

function collectTop(candidates: Entry[], capacity: number, query: string, normalizedQuery: string) {
  const heap: ScoredEntry[] = [];
  const siftDown = (start: number) => {
    let index = start;
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      let smallest = index;
      if (left < heap.length && compareEntries(heap[left], heap[smallest]) < 0) smallest = left;
      if (right < heap.length && compareEntries(heap[right], heap[smallest]) < 0) smallest = right;
      if (smallest === index) break;
      [heap[index], heap[smallest]] = [heap[smallest], heap[index]];
      index = smallest;
    }
  };
  const siftUp = (start: number) => {
    let index = start;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (compareEntries(heap[parent], heap[index]) <= 0) break;
      [heap[index], heap[parent]] = [heap[parent], heap[index]];
      index = parent;
    }
  };

  for (const entry of candidates) {
    const exactBoost = entry.normalized === normalizedQuery ? 20_000 : 0;
    const literalBoost = entry.word.startsWith(query) ? 700 : 0;
    const lengthPenalty = Math.max(0, Array.from(entry.word).length - Array.from(query).length) * 5;
    const rank = exactBoost + literalBoost + Math.log10(entry.frequency + 1) * 300 + entry.weight * 8 + entry.score - lengthPenalty;
    const scored = { ...entry, rank };

    if (heap.length < capacity) {
      heap.push(scored);
      siftUp(heap.length - 1);
    } else if (heap.length && compareEntries(scored, heap[0]) > 0) {
      heap[0] = scored;
      siftDown(0);
    }
  }

  return heap.sort((a, b) => compareEntries(b, a));
}

function lowerBound(query: string) {
  let low = 0;
  let high = entries.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (entries[middle].normalized < query) low = middle + 1;
    else high = middle;
  }
  return low;
}

function search(query: string, limit: number, offset: number) {
  const normalizedQuery = normalizeBangla(query);
  if (!normalizedQuery) {
    return { words: commonWords.slice(offset, offset + limit), total: entries.length };
  }

  const start = lowerBound(normalizedQuery);
  const candidates: Entry[] = [];
  for (let index = start; index < entries.length; index += 1) {
    const entry = entries[index];
    if (!entry.normalized.startsWith(normalizedQuery)) break;
    candidates.push(entry);
  }

  const capacity = Math.max(1, Math.min(1200, offset + limit));
  const ranked = collectTop(candidates, capacity, query, normalizedQuery);
  return {
    words: ranked.slice(offset, offset + limit).map((entry) => entry.word),
    total: candidates.length,
  };
}

async function loadDictionary(buffer: ArrayBuffer) {
  const started = performance.now();
  const bytes = new Uint8Array(buffer);
  // Some static servers transparently decompress .gz responses. Only inflate
  // when the gzip magic bytes are still present in the received payload.
  const decompressed = bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes;
  const text = strFromU8(decompressed);
  const lines = text.split('\n');
  entries = new Array(lines.length - 1);
  let outputIndex = 0;

  for (const line of lines) {
    if (!line) continue;
    const [word, rawWeight, rawFrequency] = line.split('\t');
    entries[outputIndex] = {
      word,
      normalized: normalizeBangla(word),
      weight: Number(rawWeight),
      frequency: Number(rawFrequency),
      score: 0,
    };
    outputIndex += 1;
  }
  entries.length = outputIndex;

  // The source file is sorted by normalized word, enabling binary-prefix lookup.
  commonWords = collectTop(entries, 500, '', '').map((entry) => entry.word);
  return performance.now() - started;
}

self.onmessage = async (event: MessageEvent) => {
  const message = event.data;
  try {
    if (message.type === 'load') {
      const loadTime = await loadDictionary(message.buffer as ArrayBuffer);
      self.postMessage({ type: 'ready', words: entries.length, loadTime });
      return;
    }
    if (message.type === 'search') {
      const result = search(message.query, message.limit, message.offset);
      self.postMessage({ type: 'result', id: message.id, ...result });
    }
  } catch (error) {
    self.postMessage({
      type: 'error',
      id: message.id,
      message: error instanceof Error ? error.message : 'Dictionary operation failed',
    });
  }
};
