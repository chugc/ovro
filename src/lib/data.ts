export interface KeyboardKey {
  key: string;
  bangla: string;
  width?: number;
}

export const KEYBOARD_ROWS: KeyboardKey[][] = [
  [
    { key: 'q', bangla: 'ক' }, { key: 'w', bangla: 'ও' }, { key: 'e', bangla: 'ে' },
    { key: 'r', bangla: 'র' }, { key: 't', bangla: 'ত' }, { key: 'y', bangla: 'য়' },
    { key: 'u', bangla: 'ু' }, { key: 'i', bangla: 'ি' }, { key: 'o', bangla: 'ও' },
    { key: 'p', bangla: 'প' },
  ],
  [
    { key: 'a', bangla: 'া' }, { key: 's', bangla: 'স' }, { key: 'd', bangla: 'দ' },
    { key: 'f', bangla: 'ফ' }, { key: 'g', bangla: 'গ' }, { key: 'h', bangla: 'হ' },
    { key: 'j', bangla: 'জ' }, { key: 'k', bangla: 'ক' }, { key: 'l', bangla: 'ল' },
  ],
  [
    { key: 'z', bangla: 'য' }, { key: 'x', bangla: 'ক্ষ' }, { key: 'c', bangla: 'চ' },
    { key: 'v', bangla: 'ভ' }, { key: 'b', bangla: 'ব' }, { key: 'n', bangla: 'ন' },
    { key: 'm', bangla: 'ম' },
  ],
];

export const QUICK_PHRASES = [
  { roman: 'ami', bangla: 'আমি', label: 'I / me' },
  { roman: 'tumi', bangla: 'তুমি', label: 'You' },
  { roman: 'bhalo', bangla: 'ভালো', label: 'Good' },
  { roman: 'dhonnobad', bangla: 'ধন্যবাদ', label: 'Thank you' },
  { roman: 'bhalobasha', bangla: 'ভালোবাসা', label: 'Love' },
  { roman: 'shubho sokal', bangla: 'শুভ সকাল', label: 'Good morning' },
];

export interface GuideEntry {
  roman: string;
  bangla: string;
  category: 'Vowels' | 'Consonants' | 'Everyday words';
  note?: string;
}

export const GUIDE_ENTRIES: GuideEntry[] = [
  { roman: 'a / aa', bangla: 'আ / া', category: 'Vowels', note: 'As in amar → আমার' },
  { roman: 'i', bangla: 'ই / ি', category: 'Vowels', note: 'Short i, as in ami → আমি' },
  { roman: 'ii / ee', bangla: 'ঈ / ী', category: 'Vowels', note: 'Long ee sound' },
  { roman: 'u', bangla: 'উ / ু', category: 'Vowels', note: 'Short u sound' },
  { roman: 'uu / oo', bangla: 'ঊ / ূ', category: 'Vowels', note: 'Long oo sound' },
  { roman: 'e', bangla: 'এ / ে', category: 'Vowels', note: 'As in ek → এক' },
  { roman: 'o', bangla: 'ও / ো', category: 'Vowels', note: 'Smart-O handles common words' },
  { roman: 'oi', bangla: 'ঐ / ৈ', category: 'Vowels', note: 'As in boi → বই' },
  { roman: 'ou', bangla: 'ঔ / ৌ', category: 'Vowels', note: 'The ou vowel sound' },
  { roman: 'rri', bangla: 'ঋ / ৃ', category: 'Vowels', note: 'As in rrishi → ঋষি' },
  { roman: 'k / kh', bangla: 'ক / খ', category: 'Consonants' },
  { roman: 'g / gh', bangla: 'গ / ঘ', category: 'Consonants' },
  { roman: 'ch / Ch', bangla: 'চ / ছ', category: 'Consonants', note: 'Capital letters change the sound' },
  { roman: 'j / jh', bangla: 'জ / ঝ', category: 'Consonants' },
  { roman: 'T / Th', bangla: 'ট / ঠ', category: 'Consonants' },
  { roman: 'D / Dh', bangla: 'ড / ঢ', category: 'Consonants' },
  { roman: 't / th', bangla: 'ত / থ', category: 'Consonants' },
  { roman: 'd / dh', bangla: 'দ / ধ', category: 'Consonants' },
  { roman: 'p / ph', bangla: 'প / ফ', category: 'Consonants' },
  { roman: 'b / bh', bangla: 'ব / ভ', category: 'Consonants' },
  { roman: 's / sh / Sh', bangla: 'স / শ / ষ', category: 'Consonants' },
  { roman: 'kSh', bangla: 'ক্ষ', category: 'Consonants', note: 'A common conjunct' },
  { roman: 'NG', bangla: 'জ্ঞ', category: 'Consonants', note: 'As in bijNGan → বিজ্ঞান' },
  { roman: 'ami', bangla: 'আমি', category: 'Everyday words' },
  { roman: 'tumi kemon acho?', bangla: 'তুমি কেমন আছো?', category: 'Everyday words' },
  { roman: 'dhonnobad', bangla: 'ধন্যবাদ', category: 'Everyday words' },
  { roman: 'shubho sokal', bangla: 'শুভ সকাল', category: 'Everyday words' },
  { roman: 'amar sonar bangla', bangla: 'আমার সোনার বাংলা', category: 'Everyday words' },
  { roman: 'ami banglay gan gai', bangla: 'আমি বাংলায় গান গাই', category: 'Everyday words' },
  { roman: 'bhalobasha', bangla: 'ভালোবাসা', category: 'Everyday words' },
];

export const PRACTICE_WORDS = [
  { roman: 'ami', bangla: 'আমি', english: 'I / me', hint: 'Two short vowel sounds: a-mi' },
  { roman: 'bangla', bangla: 'বাংলা', english: 'Bangla', hint: 'Use ng for ঙ and aa for া' },
  { roman: 'bhalo', bangla: 'ভালো', english: 'Good', hint: 'bh makes ভ' },
  { roman: 'bondhu', bangla: 'বন্ধু', english: 'Friend', hint: 'dh makes ধ' },
  { roman: 'gan', bangla: 'গান', english: 'Song', hint: 'g-a-n' },
  { roman: 'bhalobasha', bangla: 'ভালোবাসা', english: 'Love', hint: 'bhalo + basha' },
  { roman: 'dhonnobad', bangla: 'ধন্যবাদ', english: 'Thank you', hint: 'dh + nno + bad' },
];
