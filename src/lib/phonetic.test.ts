import { describe, expect, it } from 'vitest';
import { convertPhonetic, countCharacters, countWords, getCurrentLatinWord, getSuggestions } from './phonetic';

describe('Ovro phonetic typing', () => {
  it('converts Avro-style Banglish to Bangla', () => {
    expect(convertPhonetic('ami banglay gan gai.')).toBe('আমি বাংলায় গান গাই।');
    expect(convertPhonetic('amar sonar bangla')).toBe('আমার সোনার বাংলা');
    expect(convertPhonetic('shubho sokal')).toBe('শুভ সকাল');
  });

  it('keeps existing Bangla text intact', () => {
    expect(convertPhonetic('আমি banglay gan gai')).toBe('আমি বাংলায় গান গাই');
  });

  it('supports digit preferences', () => {
    expect(convertPhonetic('ami 5 Ta boi porechi')).toContain('৫');
    expect(convertPhonetic('ami 5 Ta boi porechi', { banglaDigits: false, banglaFullStop: true })).toContain('5');
  });

  it('offers relevant suggestions without duplicates', () => {
    const suggestions = getSuggestions('bhalob');
    expect(suggestions.some((item) => item.text === 'ভালোবাসা')).toBe(true);
    expect(new Set(suggestions.map((item) => item.text)).size).toBe(suggestions.length);
  });
});

describe('editor helpers', () => {
  it('counts words and Unicode characters', () => {
    expect(countWords(' আমি   বাংলায় গান গাই ')).toBe(4);
    expect(countWords('')).toBe(0);
    expect(countCharacters('আমি')).toBe(3);
  });

  it('finds the active Latin word', () => {
    expect(getCurrentLatinWord('ami bang', 8)).toBe('bang');
    expect(getCurrentLatinWord('ami ', 4)).toBe('');
  });
});
