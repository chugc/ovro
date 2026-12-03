#pragma once

#include <string_view>

namespace lekho::bn {

// Maps a printable ASCII key from a standard physical Bangla keyboard
// (Bijoy / UniBijoy style: 'z'/'Z' = য-ফলা/র-ফলা, 'f'/'F' = আ-কার/অ)
// to its UTF-8 Bangla character or sign. Returns empty if unmapped.
[[nodiscard]] std::string_view mapDirectBanglaKey(char ascii) noexcept;

} // namespace lekho::bn
