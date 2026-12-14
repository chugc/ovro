const CURATED_NEXT_WORDS: Record<string, string[]> = {
  'আমি': ['বাংলা', 'ভালোবাসি', 'আজ', 'একজন', 'করতে', 'যাব', 'চাই'],
  'তুমি': ['কেমন', 'কি', 'আজ', 'আমাকে', 'ভালো', 'পারো'],
  'আমার': ['নাম', 'একটি', 'বাংলা', 'ভালো', 'মনে', 'কাছে'],
  'আমরা': ['সবাই', 'বাংলা', 'একসাথে', 'আজ', 'যাব'],
  'আপনি': ['কেমন', 'কি', 'বলুন', 'চাইলে', 'জানেন'],
  'বাংলা': ['ভাষা', 'লিখি', 'শিখি', 'দেশ', 'কিবোর্ড'],
  'বাংলাদেশ': ['আমার', 'একটি', 'সরকার', 'স্বাধীন', 'জুড়ে'],
  'ভালো': ['লাগে', 'বাসি', 'কাজ', 'করে', 'আছি'],
  'আজ': ['আমি', 'তুমি', 'আমরা', 'অনেক', 'বাড়ি'],
  'একটি': ['গল্প', 'কথা', 'ছবি', 'নতুন', 'ভালো'],
  'কেমন': ['আছো', 'আছেন', 'আছে', 'লাগছে'],
  'কি': ['করব', 'হবে', 'বলতে', 'তুমি', 'ভাবে'],
  'শুভ': ['সকাল', 'রাত্রি', 'কামনা'],
  'ধন্যবাদ': ['আপনাকে', 'সবাইকে'],
};

const BENGALI_WORD = /[\u0980-\u09FF]+/gu;
const SENTENCE_BREAK = /[।.!?\n\r]+/u;

function getWords(text: string): string[] {
  return text.match(BENGALI_WORD) ?? [];
}

/**
 * Offline, privacy-preserving next-word suggestions. The small curated list is
 * combined with word sequences from the user's locally stored notes. This is
 * a lightweight contextual predictor, not a remote or generative AI service.
 */
export function getNextWordSuggestions(
  text: string,
  notes: ReadonlyArray<{ text: string }>,
  limit = 5,
): string[] {
  // Only suggest after a completed word; don't interrupt a word being typed or
  // offer continuations after a sentence-ending punctuation mark.
  if (!text || !/\s$/u.test(text) || SENTENCE_BREAK.test(text.slice(-2, -1))) return [];

  const currentSentence = text.trimEnd().split(SENTENCE_BREAK).at(-1) ?? '';
  const context = getWords(currentSentence).slice(-2);
  const previous = context.at(-1);
  if (!previous) return [];

  const ranked = new Map<string, number>();
  const add = (word: string, score: number) => {
    if (word && word !== previous) ranked.set(word, (ranked.get(word) ?? 0) + score);
  };

  for (const [index, word] of (CURATED_NEXT_WORDS[previous] ?? []).entries()) {
    add(word, 30 - index);
  }

  // Learn only from the user's existing local notes. Pair matches are stronger
  // than single-word matches, and no note text leaves the device.
  for (const note of notes) {
    for (const sentence of note.text.split(SENTENCE_BREAK)) {
      const words = getWords(sentence);
      for (let index = 0; index < words.length - 1; index += 1) {
        const next = words[index + 1];
        if (words[index] === previous) add(next, 3);
        if (context.length === 2 && words[index] === context[0] && words[index + 1] === context[1] && index + 2 < words.length) {
          add(words[index + 2], 12);
        }
      }
    }
  }

  return [...ranked.entries()]
    .sort(([wordA, scoreA], [wordB, scoreB]) => scoreB - scoreA || wordA.localeCompare(wordB, 'bn'))
    .slice(0, Math.max(0, limit))
    .map(([word]) => word);
}
