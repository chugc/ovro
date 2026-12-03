#include "lekhoni/DirectBanglaLayout.h"

namespace lekho::bn {

std::string_view mapDirectBanglaKey(char ascii) noexcept {
    switch (ascii) {
    // Digits
    case '0': return "০";
    case '1': return "১";
    case '2': return "২";
    case '3': return "৩";
    case '4': return "৪";
    case '5': return "৫";
    case '6': return "৬";
    case '7': return "৭";
    case '8': return "৮";
    case '9': return "৯";

    // Row 1 (QWERTY)
    case 'q': return "ঙ";
    case 'Q': return "ং";
    case 'w': return "য";
    case 'W': return "য়";
    case 'e': return "ড";
    case 'E': return "ঢ";
    case 'r': return "প";
    case 'R': return "ফ";
    case 't': return "ট";
    case 'T': return "ঠ";
    case 'y': return "চ";
    case 'Y': return "ছ";
    case 'u': return "জ";
    case 'U': return "ঝ";
    case 'i': return "হ";
    case 'I': return "ঞ";
    case 'o': return "গ";
    case 'O': return "ঘ";
    case 'p': return "ড়";
    case 'P': return "ঢ়";

    // Row 2 (ASDFGHJKL)
    case 'a': return "ৃ";
    case 'A': return "র্";
    case 's': return "ু";
    case 'S': return "ূ";
    case 'd': return "ি";
    case 'D': return "ী";
    case 'f': return "া";
    case 'F': return "অ";
    case 'g': return "্";
    case 'G': return "।";
    case 'h': return "ব";
    case 'H': return "ভ";
    case 'j': return "ক";
    case 'J': return "খ";
    case 'k': return "ত";
    case 'K': return "থ";
    case 'l': return "দ";
    case 'L': return "ধ";

    // Row 3 (ZXCVBNM)
    case 'z': return "্য";
    case 'Z': return "্র";
    case 'x': return "ও";
    case 'X': return "ৌ";
    case 'c': return "ে";
    case 'C': return "ৈ";
    case 'v': return "র";
    case 'V': return "ল";
    case 'b': return "ন";
    case 'B': return "ণ";
    case 'n': return "স";
    case 'N': return "ষ";
    case 'm': return "ম";
    case 'M': return "শ";

    // Punctuation / extra
    case '\\': return "ৎ";
    case '|': return "ঃ";
    case '&': return "ঁ";

    default: return {};
    }
}

} // namespace lekho::bn
