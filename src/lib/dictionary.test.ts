import { readFileSync } from 'node:fs';
import { gunzipSync, strFromU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import metadata from '../assets/ovro-words.meta.json';
import { normalizeBangla } from './dictionary';

const compressed = readFileSync(new URL('../assets/ovro-words.txt.gz', import.meta.url));
const lines = strFromU8(gunzipSync(compressed)).trimEnd().split('\n');

describe('offline Bangla word library', () => {
  it('contains the complete generated collection and essential words', () => {
    expect(lines).toHaveLength(metadata.words);
    expect(metadata.words).toBeGreaterThan(490_000);
    const words = new Set(lines.map((line) => line.split('\t')[0]));
    for (const word of ['আমি', 'বাংলাদেশ', 'ভালোবাসা', 'পরীক্ষা', 'কম্পিউটার', 'ধন্যবাদ']) {
      expect(words.has(word)).toBe(true);
    }
  });

  it('is compact and sorted for binary prefix lookup', () => {
    expect(compressed.byteLength).toBeLessThan(3 * 1024 * 1024);
    let previous = '';
    let firstInvalidIndex = -1;
    for (let index = 0; index < lines.length; index += 1) {
      const normalized = normalizeBangla(lines[index].split('\t')[0]);
      if (normalized < previous) {
        firstInvalidIndex = index;
        break;
      }
      previous = normalized;
    }
    expect(firstInvalidIndex).toBe(-1);
  });
});

describe('Bangla spelling normalization', () => {
  it('matches common short/long vowel variants', () => {
    expect(normalizeBangla('পরীক্ষা')).toBe(normalizeBangla('পরিক্ষা'));
    expect(normalizeBangla('সূর্য')).toBe(normalizeBangla('সুর্য'));
  });

  it('matches common sibilant and nasal variants', () => {
    expect(normalizeBangla('ষ')).toBe('স');
    expect(normalizeBangla('শ')).toBe('স');
    expect(normalizeBangla('ণ')).toBe('ন');
  });
});
