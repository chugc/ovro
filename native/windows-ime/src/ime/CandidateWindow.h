#pragma once

#include <windows.h>

#include <cstddef>
#include <functional>
#include <string>
#include <vector>

namespace lekho::win {

class CandidateWindow final {
public:
    using SelectionCallback = std::function<void(std::size_t)>;

    static constexpr std::size_t kCandidatesPerPage = 8;
    static constexpr std::size_t kMaximumCandidates = 40;

    CandidateWindow() = default;
    ~CandidateWindow();

    CandidateWindow(const CandidateWindow&) = delete;
    CandidateWindow& operator=(const CandidateWindow&) = delete;

    bool create(HINSTANCE instance, SelectionCallback callback, HWND owner = nullptr);
    void destroy() noexcept;

    void setCandidates(std::vector<std::wstring> candidates, std::wstring composition = {});
    void clear() noexcept;
    void show(int x, int y);
    void hide() noexcept;

    void selectNext() noexcept;
    void selectPrevious() noexcept;
    void selectNextPage() noexcept;
    void selectPreviousPage() noexcept;
    void select(std::size_t index) noexcept;

    [[nodiscard]] bool isVisible() const noexcept { return visible_; }
    [[nodiscard]] std::size_t count() const noexcept { return candidates_.size(); }
    [[nodiscard]] std::size_t selectedIndex() const noexcept { return selectedIndex_; }
    [[nodiscard]] std::size_t pageStart() const noexcept;
    [[nodiscard]] std::size_t pageCount() const noexcept;
    [[nodiscard]] std::size_t currentPage() const noexcept;
    [[nodiscard]] const std::wstring& selected() const noexcept;
    [[nodiscard]] const std::wstring& at(std::size_t index) const noexcept;

private:
    static LRESULT CALLBACK windowProc(HWND window, UINT message, WPARAM wParam, LPARAM lParam);
    LRESULT handleMessage(HWND window, UINT message, WPARAM wParam, LPARAM lParam);
    void paint(HWND window);
    void updateSize();
    void invalidate() noexcept;
    void updateHover(int y);

    static constexpr wchar_t kClassName[] = L"OvroCandidateWindow";
    static constexpr std::size_t kNoIndex = static_cast<std::size_t>(-1);

    HWND window_ = nullptr;
    HFONT font_ = nullptr;
    HFONT selectedFont_ = nullptr;
    HFONT smallFont_ = nullptr;
    HFONT boldFont_ = nullptr;
    std::vector<std::wstring> candidates_;
    std::wstring composition_;
    SelectionCallback callback_;
    std::size_t selectedIndex_ = 0;
    std::size_t hoveredIndex_ = kNoIndex;
    int width_ = 400;
    int height_ = 208;
    bool visible_ = false;
    bool trackingMouse_ = false;
};

} // namespace lekho::win
