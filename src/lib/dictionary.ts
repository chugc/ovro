export type DictionaryStatus = 'loading' | 'ready' | 'error';

export interface DictionarySearchResult {
  words: string[];
  total: number;
}

export interface DictionaryWorkerSearch {
  type: 'search';
  id: number;
  query: string;
  limit: number;
  offset: number;
}

export function normalizeBangla(value: string): string {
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
