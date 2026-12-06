export interface TextStyleOption {
  id: string;
  name: string;
  transform: (text: string) => string;
}

function mapAlphaNum(
  text: string,
  upperStart: number,
  lowerStart: number,
  digitStart?: number,
  exceptions: Record<string, string> = {},
): string {
  let out = '';
  for (const ch of text) {
    if (exceptions[ch]) {
      out += exceptions[ch];
      continue;
    }
    const code = ch.codePointAt(0)!;
    if (code >= 65 && code <= 90) {
      out += String.fromCodePoint(upperStart + (code - 65));
    } else if (code >= 97 && code <= 122) {
      out += String.fromCodePoint(lowerStart + (code - 97));
    } else if (digitStart !== undefined && code >= 48 && code <= 57) {
      out += String.fromCodePoint(digitStart + (code - 48));
    } else {
      out += ch;
    }
  }
  return out;
}

function mapTable(text: string, table: Record<string, string>): string {
  let out = '';
  for (const ch of text) {
    out += table[ch] ?? table[ch.toLowerCase()] ?? ch;
  }
  return out;
}

function combineEach(text: string, combining: string): string {
  let out = '';
  for (const ch of text) {
    out += ch === ' ' ? ' ' : ch + combining;
  }
  return out;
}

const SMALL_CAPS: Record<string, string> = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
  j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

const SUPERSCRIPT: Record<string, string> = {
  a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ',
  j: 'ʲ', k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', q: 'ᑫ', r: 'ʳ',
  s: 'ˢ', t: 'ᵗ', u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ',
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
};

const CUTE_MAP: Record<string, string> = {
  a: 'α', b: 'в', c: '¢', d: '∂', e: 'є', f: 'ƒ', g: 'g', h: 'н', i: 'ι',
  j: 'נ', k: 'к', l: 'ℓ', m: 'м', n: 'η', o: 'σ', p: 'ρ', q: 'q', r: 'я',
  s: 'ѕ', t: 'т', u: 'υ', v: 'ν', w: 'ω', x: 'χ', y: 'у', z: 'z',
};

const BUBBLE_DARK = (text: string) =>
  mapAlphaNum(text, 0x1f150, 0x1f150);

const SQUARE_DARK = (text: string) =>
  mapAlphaNum(text, 0x1f170, 0x1f170);

const SQUARE_LIGHT = (text: string) =>
  mapAlphaNum(text, 0x1f130, 0x1f130);

export const TEXT_STYLES: TextStyleOption[] = [
  { id: 'bold-script', name: 'Bold Script', transform: (t) => mapAlphaNum(t, 0x1d4d0, 0x1d4ea) },
  { id: 'sans-bold', name: 'Sans Bold', transform: (t) => mapAlphaNum(t, 0x1d5d4, 0x1d5ee, 0x1d7ec) },
  { id: 'sans-italic', name: 'Sans Italic', transform: (t) => mapAlphaNum(t, 0x1d608, 0x1d622) },
  { id: 'double-struck', name: 'Double Struck', transform: (t) => mapAlphaNum(t, 0x1d538, 0x1d552, 0x1d7d8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }) },
  { id: 'small-caps', name: 'Small Caps', transform: (t) => mapTable(t.toLowerCase(), SMALL_CAPS) },
  { id: 'monospace', name: 'Monospace', transform: (t) => mapAlphaNum(t, 0x1d670, 0x1d68a, 0x1d7f6) },
  { id: 'serif-bold', name: 'Serif Bold', transform: (t) => mapAlphaNum(t, 0x1d400, 0x1d41a, 0x1d7ce) },
  { id: 'fraktur', name: 'Gothic / Fraktur', transform: (t) => mapAlphaNum(t, 0x1d504, 0x1d51e, undefined, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' }) },
  { id: 'bold-fraktur', name: 'Bold Gothic', transform: (t) => mapAlphaNum(t, 0x1d56c, 0x1d586) },
  { id: 'superscript', name: 'Superscript', transform: (t) => mapTable(t.toLowerCase(), SUPERSCRIPT) },
  { id: 'circled', name: 'Circled', transform: (t) => mapAlphaNum(t, 0x24b6, 0x24d0, 0x2460) },
  { id: 'circled-dark', name: 'Dark Circled', transform: BUBBLE_DARK },
  { id: 'squared', name: 'Squared', transform: SQUARE_LIGHT },
  { id: 'squared-dark', name: 'Dark Squared', transform: SQUARE_DARK },
  { id: 'fullwidth', name: 'Fullwidth', transform: (t) => mapAlphaNum(t, 0xff21, 0xff41, 0xff10) },
  { id: 'cute', name: 'Aesthetic', transform: (t) => mapTable(t.toLowerCase(), CUTE_MAP) },
  { id: 'strike', name: 'Strikethrough', transform: (t) => combineEach(t, '\u0336') },
  { id: 'underline', name: 'Underline', transform: (t) => combineEach(t, '\u0332') },
  { id: 'dots-below', name: 'Dots Below', transform: (t) => combineEach(t, '\u0324') },
  { id: 'rings-above', name: 'Rings Above', transform: (t) => combineEach(t, '\u030a') },
  { id: 'no-sign', name: 'Crossed Out', transform: (t) => combineEach(t, '\u20e0') },
];
