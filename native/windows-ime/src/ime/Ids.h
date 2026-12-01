#pragma once

#include <guiddef.h>

namespace lekho::win {

// Ovro-owned COM identifiers, distinct from the upstream Lekhoni IME so both
// can be installed side by side without overwriting each other's registration.
constexpr CLSID kTextServiceClsid = {
    0xC4996A5E, 0x7B08, 0x40E9,
    {0xB0, 0x61, 0x7A, 0xA5, 0x35, 0xA2, 0xA6, 0x4B}};

constexpr GUID kLanguageProfileGuid = {
    0xCE4AA4B0, 0x93D7, 0x4152,
    {0x95, 0xA6, 0x52, 0x11, 0x8C, 0x4C, 0x3F, 0xE0}};

// Identifies the single display attribute this text service publishes. Hosts
// resolve GUID_PROP_ATTRIBUTE values through ITfCategoryMgr, so the identifier
// has to stay stable for the lifetime of the profile.
constexpr GUID kCompositionDisplayAttributeGuid = {
    0xABB5C4D0, 0xEEC9, 0x4864,
    {0xB7, 0x7B, 0x63, 0xD3, 0x5E, 0x48, 0x4A, 0x53}};

// Identifies the candidate list this text service publishes as a TSF UI
// element. The system candidate UI reports it back through GetGUID.
constexpr GUID kCandidateListUiElementGuid = {
    0x8C8F17DA, 0x3D84, 0x48A8,
    {0x9F, 0x6E, 0x48, 0xCD, 0xE7, 0x10, 0x5C, 0xD0}};

} // namespace lekho::win
