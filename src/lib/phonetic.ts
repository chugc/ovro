import { BANGLISH_DICTIONARY, toBangla } from '@subhesadek/avro-phonetic';

export interface PhoneticOptions {
  banglaDigits: boolean;
  banglaFullStop: boolean;
}

const EVERYDAY_WORDS: Record<string, string> = {
  shubho: 'শুভ',
  subho: 'শুভ',
  sokal: 'সকাল',
  shokal: 'সকাল',
  bikal: 'বিকাল',
  ratri: 'রাত্রি',
  bhalobashi: 'ভালোবাসি',
  bhalobasa: 'ভালোবাসা',
  bhalobasha: 'ভালোবাসা',
  dhonnobad: 'ধন্যবাদ',
  dhanyabad: 'ধন্যবাদ',
  gai: 'গাই',
  gaan: 'গান',
  gaite: 'গাইতে',
  gailam: 'গাইলাম',
  kemon: 'কেমন',
  acho: 'আছো',
  achi: 'আছি',
  bangla: 'বাংলা',
  banglay: 'বাংলায়',
  bondhu: 'বন্ধু',
  bondhura: 'বন্ধুরা',
  poribar: 'পরিবার',
  shanti: 'শান্তি',
  hashy: 'হাস্য',
  hashi: 'হাসি',
  mukher: 'মুখের',
  bhalobashar: 'ভালোবাসার',
  manush: 'মানুষ',
  prithibi: 'পৃথিবী',
  shundor: 'সুন্দর',
  sundor: 'সুন্দর',
  shikhbo: 'শিখব',
  likhi: 'লিখি',
  likhte: 'লিখতে',
  lekha: 'লেখা',
  ovro: 'অভ্র',
};

export const OVRO_DICTIONARY = Object.freeze({
  ...BANGLISH_DICTIONARY,
  ...EVERYDAY_WORDS,
});

export function convertPhonetic(
  input: string,
  options: PhoneticOptions = { banglaDigits: true, banglaFullStop: true },
): string {
  if (!input) return '';
  return toBangla(input, {
    dictionary: OVRO_DICTIONARY,
    banglaDigits: options.banglaDigits,
    banglaFullStop: options.banglaFullStop,
  });
}

export interface Suggestion {
  text: string;
  roman: string;
}

export function getSuggestions(raw: string, limit = 5): Suggestion[] {
  const query = raw.trim().toLowerCase();
  if (!query) return [];

  const matches: Suggestion[] = [];
  const seen = new Set<string>();
  const add = (roman: string, text: string) => {
    if (!text || seen.has(text)) return;
    seen.add(text);
    matches.push({ roman, text });
  };

  add(raw, convertPhonetic(raw));
  if (OVRO_DICTIONARY[query]) add(query, OVRO_DICTIONARY[query]);

  const everydayMatches = Object.entries(EVERYDAY_WORDS)
    .filter(([roman]) => roman.startsWith(query) && roman !== query)
    .sort(([a], [b]) => a.length - b.length || a.localeCompare(b));
  everydayMatches.forEach(([roman, text]) => add(roman, text));

  if (matches.length < limit) {
    Object.entries(BANGLISH_DICTIONARY)
      .filter(([roman]) => roman.startsWith(query) && roman !== query)
      .sort(([a], [b]) => a.length - b.length || a.localeCompare(b))
      .forEach(([roman, text]) => add(roman, text));
  }

  return matches.slice(0, limit);
}

export function countWords(text: string): number {
  const normalized = text.trim();
  return normalized ? normalized.split(/\s+/u).filter(Boolean).length : 0;
}

export function countCharacters(text: string): number {
  return Array.from(text).length;
}

export function getCurrentLatinWord(value: string, caret: number): string {
  return value.slice(0, caret).match(/[A-Za-z]+$/)?.[0] ?? '';
}
