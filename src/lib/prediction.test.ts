import { describe, expect, it } from 'vitest';
import { getNextWordSuggestions } from './prediction';

describe('offline next-word suggestions', () => {
  it('suggests likely continuations after a completed Bangla word', () => {
    expect(getNextWordSuggestions('আমি ', [])).toContain('বাংলা');
    expect(getNextWordSuggestions('তুমি ', [])).toContain('কেমন');
  });

  it('does not interrupt a word or a sentence ending', () => {
    expect(getNextWordSuggestions('আমি বাং', [])).toEqual([]);
    expect(getNextWordSuggestions('আমি। ', [])).toEqual([]);
    expect(getNextWordSuggestions('', [])).toEqual([]);
  });

  it('learns useful local continuations from saved notes', () => {
    const notes = [
      { text: 'আমি বাংলা লিখি।' },
      { text: 'আমি বাংলা শিখি।' },
      { text: 'আমি বাংলা লিখি।' },
    ];
    expect(getNextWordSuggestions('আমি বাংলা ', notes)[0]).toBe('লিখি');
  });

  it('respects the requested result limit', () => {
    expect(getNextWordSuggestions('আমি ', [], 2)).toHaveLength(2);
  });
});
