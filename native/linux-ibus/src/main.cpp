#include <ibus.h>

#include "lekhoni/AvroLayoutEngine.h"
#include "lekhoni/DirectBanglaLayout.h"
#include "lekhoni/InputEngine.h"
#include "lekhoni/Utf.h"

#include <algorithm>
#include <cstddef>
#include <fstream>
#include <string>
#include <vector>

namespace {

enum class InputMode {
    OvroPhonetic,
    DirectBangla,
    English,
};

struct OvroEngine {
    IBusEngine parent;
};

struct OvroEngineClass {
    IBusEngineClass parent;
};

constexpr std::size_t kPageSize = 8;

lekho::bn::InputEngine g_engine;
IBusLookupTable* g_table = nullptr;
InputMode g_mode = InputMode::OvroPhonetic;
bool g_initialized = false;

std::string readFile(const std::string& path) {
    std::ifstream in(path, std::ios::binary | std::ios::ate);
    if (!in) return {};
    const auto size = in.tellg();
    if (size <= 0) return {};
    std::string data(static_cast<std::size_t>(size), '\0');
    in.seekg(0);
    in.read(data.data(), size);
    return data;
}

void ensureEngineLoaded() {
    if (g_initialized) return;
    g_initialized = true;

    const char* dirs[] = {"/usr/share/ovro-ibus/", "/usr/share/ovro/data/", "./data/", "./"};
    for (const char* dir : dirs) {
        const std::string base(dir);
        const std::string core = readFile(base + "LekhoniCore.bgk");
        if (core.empty() || !g_engine.loadDictionary(core)) continue;

        const std::string phrases = readFile(base + "LekhoniPhrases.bgk");
        if (!phrases.empty()) g_engine.loadPhrases(phrases);
        const std::string trigrams = readFile(base + "LekhoniTrigrams.dat");
        if (!trigrams.empty()) g_engine.loadTrigrams(trigrams);
        const std::string layout = readFile(base + "AvroLayout.dat");
        if (!layout.empty()) lekho::bn::setSharedAvroLayout(layout);
        break;
    }
}

void updatePreeditAndCandidates(IBusEngine* engine) {
    const auto& candidates = g_engine.candidates();
    if (g_engine.rawInput().empty() || candidates.empty()) {
        ibus_engine_hide_preedit_text(engine);
        ibus_engine_hide_lookup_table(engine);
        return;
    }

    const std::string& direct = g_engine.directOutput();
    IBusText* preedit = ibus_text_new_from_string(direct.c_str());
    ibus_text_append_attribute(preedit, IBUS_ATTR_TYPE_UNDERLINE, IBUS_ATTR_UNDERLINE_SINGLE,
                               0, static_cast<gint>(g_utf8_strlen(direct.c_str(), -1)));
    ibus_engine_update_preedit_text(engine, preedit, static_cast<guint>(g_utf8_strlen(direct.c_str(), -1)), TRUE);

    ibus_lookup_table_clear(g_table);
    for (const auto& cand : candidates) {
        ibus_lookup_table_append_candidate(g_table, ibus_text_new_from_string(cand.utf8.c_str()));
    }
    ibus_lookup_table_set_cursor_pos(g_table, 0);
    ibus_engine_update_lookup_table(engine, g_table, TRUE);
}

void commitCandidate(IBusEngine* engine, std::size_t index, const char* trailing = "") {
    const auto& candidates = g_engine.candidates();
    std::string text;
    if (index < candidates.size()) {
        text = candidates[index].utf8;
        g_engine.recordSelection(g_engine.rawInput(), text, 0);
        g_engine.setContextWord(text);
    } else {
        text = g_engine.directOutput();
    }
    text += trailing;

    g_engine.reset();
    ibus_engine_hide_preedit_text(engine);
    ibus_engine_hide_lookup_table(engine);
    ibus_engine_commit_text(engine, ibus_text_new_from_string(text.c_str()));
}

gboolean ovroProcessKeyEvent(IBusEngine* engine, guint keyval, guint keycode, guint state) {
    (void)keycode;
    if (state & IBUS_RELEASE_MASK) {
        return FALSE;
    }

    // F12 cycles modes: Ovro Phonetic -> Direct Bangla -> English
    if (keyval == IBUS_KEY_F12 && !(state & (IBUS_CONTROL_MASK | IBUS_MOD1_MASK | IBUS_SHIFT_MASK))) {
        if (!g_engine.rawInput().empty()) {
            commitCandidate(engine, ibus_lookup_table_get_cursor_pos(g_table));
        }
        switch (g_mode) {
        case InputMode::OvroPhonetic: g_mode = InputMode::DirectBangla; break;
        case InputMode::DirectBangla: g_mode = InputMode::English; break;
        case InputMode::English: g_mode = InputMode::OvroPhonetic; break;
        }
        return TRUE;
    }

    if (g_mode == InputMode::English) {
        return FALSE;
    }

    if (state & (IBUS_CONTROL_MASK | IBUS_MOD1_MASK)) {
        return FALSE;
    }

    if (g_mode == InputMode::DirectBangla) {
        if (keyval >= 0x20 && keyval <= 0x7E) {
            const std::string_view mapped = lekho::bn::mapDirectBanglaKey(static_cast<char>(keyval));
            if (!mapped.empty()) {
                std::string out(mapped);
                ibus_engine_commit_text(engine, ibus_text_new_from_string(out.c_str()));
                return TRUE;
            }
        }
        return FALSE;
    }

    // Ovro Phonetic mode
    if (!g_engine.rawInput().empty()) {
        if (keyval == IBUS_KEY_BackSpace) {
            g_engine.backspace();
            updatePreeditAndCandidates(engine);
            return TRUE;
        }
        if (keyval == IBUS_KEY_Escape) {
            g_engine.reset();
            ibus_engine_hide_preedit_text(engine);
            ibus_engine_hide_lookup_table(engine);
            return TRUE;
        }
        if (keyval == IBUS_KEY_space) {
            commitCandidate(engine, ibus_lookup_table_get_cursor_pos(g_table), " ");
            return TRUE;
        }
        if (keyval == IBUS_KEY_Return || keyval == IBUS_KEY_KP_Enter) {
            commitCandidate(engine, ibus_lookup_table_get_cursor_pos(g_table));
            return TRUE;
        }
        if (keyval == IBUS_KEY_Down) {
            ibus_lookup_table_cursor_down(g_table);
            ibus_engine_update_lookup_table(engine, g_table, TRUE);
            return TRUE;
        }
        if (keyval == IBUS_KEY_Up) {
            ibus_lookup_table_cursor_up(g_table);
            ibus_engine_update_lookup_table(engine, g_table, TRUE);
            return TRUE;
        }
        if (keyval == IBUS_KEY_Page_Down) {
            ibus_lookup_table_page_down(g_table);
            ibus_engine_update_lookup_table(engine, g_table, TRUE);
            return TRUE;
        }
        if (keyval == IBUS_KEY_Page_Up) {
            ibus_lookup_table_page_up(g_table);
            ibus_engine_update_lookup_table(engine, g_table, TRUE);
            return TRUE;
        }
        if (keyval >= IBUS_KEY_1 && keyval <= IBUS_KEY_8) {
            const guint pageStart =
                (ibus_lookup_table_get_cursor_pos(g_table) / kPageSize) * kPageSize;
            const std::size_t idx = pageStart + static_cast<std::size_t>(keyval - IBUS_KEY_1);
            if (idx < g_engine.candidates().size()) {
                commitCandidate(engine, idx);
                return TRUE;
            }
        }
    }

    if ((keyval >= 'a' && keyval <= 'z') || (keyval >= 'A' && keyval <= 'Z') ||
        (keyval >= '0' && keyval <= '9') || keyval == '`' || keyval == '^') {
        if (g_engine.appendCodePoint(static_cast<char32_t>(keyval))) {
            updatePreeditAndCandidates(engine);
            return TRUE;
        }
    }

    return FALSE;
}

void ovroEngineReset(IBusEngine* engine) {
    g_engine.reset();
    ibus_engine_hide_preedit_text(engine);
    ibus_engine_hide_lookup_table(engine);
}

void ovroEngineFocusOut(IBusEngine* engine) {
    // Context belongs to the focused text field. Never let the previous
    // application's word chain influence suggestions in the next one.
    g_engine.reset();
    g_engine.clearContext();
    ibus_engine_hide_preedit_text(engine);
    ibus_engine_hide_lookup_table(engine);
}

G_DEFINE_TYPE(OvroEngine, ovro_engine, IBUS_TYPE_ENGINE)

void ovro_engine_init(OvroEngine* self) {
    (void)self;
    ensureEngineLoaded();
    if (!g_table) {
        g_table = ibus_lookup_table_new(kPageSize, 0, TRUE, TRUE);
        g_object_ref_sink(g_table);
    }
}

void ovro_engine_class_init(OvroEngineClass* klass) {
    IBusEngineClass* engineClass = IBUS_ENGINE_CLASS(klass);
    engineClass->process_key_event = ovroProcessKeyEvent;
    engineClass->reset = ovroEngineReset;
    engineClass->focus_out = ovroEngineFocusOut;
}

void onBusDisconnected(IBusBus* bus, gpointer userData) {
    (void)bus;
    (void)userData;
    ibus_quit();
}

} // namespace

int main(int argc, char** argv) {
    (void)argc;
    (void)argv;
    ibus_init();

    IBusBus* bus = ibus_bus_new();
    g_signal_connect(bus, "disconnected", G_CALLBACK(onBusDisconnected), nullptr);

    IBusFactory* factory = ibus_factory_new(ibus_bus_get_connection(bus));
    ibus_factory_add_engine(factory, "ovro", ovro_engine_get_type());

    if (!ibus_bus_request_name(bus, "org.freedesktop.IBus.Ovro", 0)) {
        return 1;
    }

    ibus_main();
    return 0;
}
