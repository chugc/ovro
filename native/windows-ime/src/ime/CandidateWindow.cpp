#include "CandidateWindow.h"

#include <windowsx.h>

#include <algorithm>
#include <utility>

namespace lekho::win {
namespace {

constexpr int kMinimumWidth = 400;
constexpr int kMaximumWidth = 620;
constexpr int kHeaderHeight = 84;
constexpr int kItemHeight = 38;
constexpr int kFooterHeight = 54;
constexpr int kCornerRadius = 18;

constexpr COLORREF kBackground = RGB(251, 252, 255);
constexpr COLORREF kBorder = RGB(216, 224, 236);
constexpr COLORREF kText = RGB(22, 32, 51);
constexpr COLORREF kMuted = RGB(100, 112, 132);
constexpr COLORREF kAccent = RGB(39, 103, 210);
constexpr COLORREF kAccentDark = RGB(25, 75, 157);
constexpr COLORREF kAccentSoft = RGB(232, 240, 255);
constexpr COLORREF kHover = RGB(241, 244, 249);
constexpr COLORREF kDivider = RGB(229, 234, 242);

HFONT createFont(int height, int weight, const wchar_t* family) noexcept {
    return CreateFontW(-height, 0, 0, 0, weight, FALSE, FALSE, FALSE, DEFAULT_CHARSET,
                       OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY,
                       DEFAULT_PITCH | FF_DONTCARE, family);
}

void roundedFill(HDC deviceContext, const RECT& rectangle, COLORREF color,
                 int radius = 12) noexcept {
    HBRUSH brush = CreateSolidBrush(color);
    HPEN pen = CreatePen(PS_SOLID, 1, color);
    if (brush == nullptr || pen == nullptr) {
        if (brush != nullptr) {
            DeleteObject(brush);
        }
        if (pen != nullptr) {
            DeleteObject(pen);
        }
        return;
    }
    HGDIOBJ oldBrush = SelectObject(deviceContext, brush);
    HGDIOBJ oldPen = SelectObject(deviceContext, pen);
    RoundRect(deviceContext, rectangle.left, rectangle.top, rectangle.right,
              rectangle.bottom, radius, radius);
    SelectObject(deviceContext, oldBrush);
    SelectObject(deviceContext, oldPen);
    DeleteObject(brush);
    DeleteObject(pen);
}

void solidFill(HDC deviceContext, const RECT& rectangle, COLORREF color) noexcept {
    HBRUSH brush = CreateSolidBrush(color);
    if (brush != nullptr) {
        FillRect(deviceContext, &rectangle, brush);
        DeleteObject(brush);
    }
}

void drawLabel(HDC deviceContext, HFONT font, COLORREF color, const std::wstring& text,
               RECT rectangle, UINT flags) noexcept {
    if (font == nullptr) {
        return;
    }
    HGDIOBJ oldFont = SelectObject(deviceContext, font);
    SetTextColor(deviceContext, color);
    SetBkMode(deviceContext, TRANSPARENT);
    DrawTextW(deviceContext, text.c_str(), static_cast<int>(text.size()), &rectangle,
              flags | DT_NOPREFIX);
    SelectObject(deviceContext, oldFont);
}

} // namespace

CandidateWindow::~CandidateWindow() {
    destroy();
}

bool CandidateWindow::create(HINSTANCE instance, SelectionCallback callback, HWND owner) {
    if (window_ != nullptr) {
        return true;
    }

    callback_ = std::move(callback);
    WNDCLASSEXW windowClass{};
    windowClass.cbSize = sizeof(windowClass);
    windowClass.style = CS_HREDRAW | CS_VREDRAW | CS_DROPSHADOW;
    windowClass.lpfnWndProc = &CandidateWindow::windowProc;
    windowClass.hInstance = instance;
    windowClass.hCursor = LoadCursorW(nullptr, IDC_ARROW);
    windowClass.lpszClassName = kClassName;

    if (RegisterClassExW(&windowClass) == 0 && GetLastError() != ERROR_CLASS_ALREADY_EXISTS) {
        return false;
    }

    if (owner == nullptr) {
        owner = GetFocus();
    }
    if (owner == nullptr) {
        owner = GetActiveWindow();
    }
    // TOPMOST keeps the list visible above windows that sit in higher z-order
    // bands. Focus changes hide it, so the popup cannot outlive its document.
    window_ = CreateWindowExW(WS_EX_TOPMOST | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE,
                              kClassName, L"Ovro Anywhere", WS_POPUP, 0, 0, width_, height_,
                              owner, nullptr, instance, this);
    if (window_ == nullptr) {
        return false;
    }

    font_ = createFont(19, FW_NORMAL, L"Nirmala UI");
    selectedFont_ = createFont(27, FW_SEMIBOLD, L"Nirmala UI");
    smallFont_ = createFont(12, FW_NORMAL, L"Segoe UI");
    boldFont_ = createFont(13, FW_SEMIBOLD, L"Segoe UI");
    if (font_ == nullptr || selectedFont_ == nullptr || smallFont_ == nullptr ||
        boldFont_ == nullptr) {
        destroy();
        return false;
    }
    updateSize();
    return true;
}

void CandidateWindow::destroy() noexcept {
    if (window_ != nullptr) {
        DestroyWindow(window_);
        window_ = nullptr;
    }
    for (HFONT* font : {&font_, &selectedFont_, &smallFont_, &boldFont_}) {
        if (*font != nullptr) {
            DeleteObject(*font);
            *font = nullptr;
        }
    }
    candidates_.clear();
    composition_.clear();
    selectedIndex_ = 0;
    hoveredIndex_ = kNoIndex;
    visible_ = false;
    trackingMouse_ = false;
}

void CandidateWindow::setCandidates(std::vector<std::wstring> candidates,
                                    std::wstring composition) {
    if (candidates.size() > kMaximumCandidates) {
        candidates.resize(kMaximumCandidates);
    }
    candidates_ = std::move(candidates);
    composition_ = std::move(composition);
    selectedIndex_ = 0;
    hoveredIndex_ = kNoIndex;
    if (candidates_.empty()) {
        hide();
    } else {
        updateSize();
        invalidate();
    }
}

void CandidateWindow::clear() noexcept {
    candidates_.clear();
    composition_.clear();
    selectedIndex_ = 0;
    hoveredIndex_ = kNoIndex;
    hide();
}

void CandidateWindow::show(int x, int y) {
    if (window_ == nullptr || candidates_.size() < 2) {
        hide();
        return;
    }

    int monitorLeft = 0;
    int monitorTop = 0;
    int monitorRight = GetSystemMetrics(SM_CXSCREEN);
    int monitorBottom = GetSystemMetrics(SM_CYSCREEN);
    // Use the work area of the anchor's monitor, so the popup never opens
    // below the taskbar or onto a different display.
    const POINT anchorPoint{x, y};
    HMONITOR monitor = MonitorFromPoint(anchorPoint, MONITOR_DEFAULTTONEAREST);
    MONITORINFO monitorInfo{sizeof(monitorInfo)};
    if (monitor != nullptr && GetMonitorInfoW(monitor, &monitorInfo)) {
        monitorLeft = monitorInfo.rcWork.left;
        monitorTop = monitorInfo.rcWork.top;
        monitorRight = monitorInfo.rcWork.right;
        monitorBottom = monitorInfo.rcWork.bottom;
    }

    int left = x;
    int top = y;
    if (left + width_ > monitorRight - 8) {
        left = (std::max)(monitorLeft, monitorRight - width_ - 8);
    }
    if (top + height_ > monitorBottom - 8) {
        top = (std::max)(monitorTop, y - height_ - kItemHeight);
    }
    left = (std::max)(monitorLeft, left);
    top = (std::max)(monitorTop, top);

    SetWindowPos(window_, HWND_TOP, left, top, width_, height_,
                 SWP_NOACTIVATE | SWP_SHOWWINDOW);
    visible_ = true;
}

void CandidateWindow::hide() noexcept {
    if (window_ != nullptr && visible_) {
        ShowWindow(window_, SW_HIDE);
    }
    visible_ = false;
    hoveredIndex_ = kNoIndex;
    trackingMouse_ = false;
}

void CandidateWindow::selectNext() noexcept {
    if (!candidates_.empty()) {
        select((selectedIndex_ + 1) % candidates_.size());
    }
}

void CandidateWindow::selectPrevious() noexcept {
    if (!candidates_.empty()) {
        select((selectedIndex_ + candidates_.size() - 1) % candidates_.size());
    }
}

void CandidateWindow::selectNextPage() noexcept {
    const std::size_t next = pageStart() + kCandidatesPerPage;
    if (next < candidates_.size()) {
        select(next);
    }
}

void CandidateWindow::selectPreviousPage() noexcept {
    const std::size_t page = currentPage();
    if (page > 0) {
        select((page - 1) * kCandidatesPerPage);
    }
}

void CandidateWindow::select(std::size_t index) noexcept {
    if (index >= candidates_.size() || index == selectedIndex_) {
        return;
    }
    const std::size_t oldPage = currentPage();
    selectedIndex_ = index;
    hoveredIndex_ = kNoIndex;
    if (oldPage != currentPage()) {
        updateSize();
    }
    invalidate();
}

std::size_t CandidateWindow::pageStart() const noexcept {
    return candidates_.empty() ? 0 : currentPage() * kCandidatesPerPage;
}

std::size_t CandidateWindow::pageCount() const noexcept {
    return candidates_.empty()
               ? 0
               : (candidates_.size() + kCandidatesPerPage - 1) / kCandidatesPerPage;
}

std::size_t CandidateWindow::currentPage() const noexcept {
    return candidates_.empty() ? 0 : selectedIndex_ / kCandidatesPerPage;
}

const std::wstring& CandidateWindow::selected() const noexcept {
    static const std::wstring empty;
    return selectedIndex_ < candidates_.size() ? candidates_[selectedIndex_] : empty;
}

const std::wstring& CandidateWindow::at(std::size_t index) const noexcept {
    static const std::wstring empty;
    return index < candidates_.size() ? candidates_[index] : empty;
}

void CandidateWindow::invalidate() noexcept {
    if (window_ != nullptr) {
        InvalidateRect(window_, nullptr, FALSE);
    }
}

void CandidateWindow::updateSize() {
    int maximumWidth = 0;
    HDC deviceContext = GetDC(window_);
    if (deviceContext != nullptr) {
        const auto measure = [&](const std::wstring& text, HFONT font) {
            if (text.empty() || font == nullptr) {
                return 0;
            }
            HGDIOBJ oldFont = SelectObject(deviceContext, font);
            SIZE extent{};
            GetTextExtentPoint32W(deviceContext, text.c_str(), static_cast<int>(text.size()),
                                  &extent);
            SelectObject(deviceContext, oldFont);
            return static_cast<int>(extent.cx);
        };
        for (const auto& candidate : candidates_) {
            maximumWidth = (std::max)(maximumWidth, measure(candidate, font_) + 104);
        }
        maximumWidth = (std::max)(maximumWidth, measure(selected(), selectedFont_) + 44);
        maximumWidth = (std::max)(maximumWidth, measure(composition_, smallFont_) + 160);
        ReleaseDC(window_, deviceContext);
    }

    width_ = (std::max)(kMinimumWidth, (std::min)(kMaximumWidth, maximumWidth));
    const std::size_t visibleItems =
        (std::min)(kCandidatesPerPage, candidates_.size() - pageStart());
    height_ = kHeaderHeight + static_cast<int>(visibleItems) * kItemHeight + kFooterHeight;

    if (window_ != nullptr) {
        if (visible_) {
            SetWindowPos(window_, nullptr, 0, 0, width_, height_,
                         SWP_NOMOVE | SWP_NOZORDER | SWP_NOACTIVATE);
        }
        HRGN region = CreateRoundRectRgn(0, 0, width_ + 1, height_ + 1,
                                         kCornerRadius, kCornerRadius);
        if (region != nullptr) {
            // On success the window owns the region and deletes it itself.
            if (SetWindowRgn(window_, region, TRUE) == 0) {
                DeleteObject(region);
            }
        }
    }
}

void CandidateWindow::paint(HWND window) {
    PAINTSTRUCT paint{};
    HDC deviceContext = BeginPaint(window, &paint);
    RECT client{};
    GetClientRect(window, &client);

    HBRUSH background = CreateSolidBrush(kBackground);
    HPEN border = CreatePen(PS_SOLID, 1, kBorder);
    if (background != nullptr && border != nullptr) {
        HGDIOBJ oldBrush = SelectObject(deviceContext, background);
        HGDIOBJ oldPen = SelectObject(deviceContext, border);
        RoundRect(deviceContext, client.left, client.top, client.right, client.bottom,
                  kCornerRadius, kCornerRadius);
        SelectObject(deviceContext, oldBrush);
        SelectObject(deviceContext, oldPen);
    } else {
        solidFill(deviceContext, client, kBackground);
    }
    if (background != nullptr) {
        DeleteObject(background);
    }
    if (border != nullptr) {
        DeleteObject(border);
    }

    // Compact brand line, then the exact word F12/Space/Enter will commit.
    drawLabel(deviceContext, boldFont_, kAccent, L"OVRO",
              RECT{18, 11, 62, 30}, DT_LEFT | DT_SINGLELINE | DT_VCENTER);
    drawLabel(deviceContext, smallFont_, kMuted, L"ANYWHERE",
              RECT{60, 11, 140, 30}, DT_LEFT | DT_SINGLELINE | DT_VCENTER);
    drawLabel(deviceContext, smallFont_, kMuted, composition_,
              RECT{145, 10, client.right - 18, 31},
              DT_RIGHT | DT_SINGLELINE | DT_VCENTER | DT_END_ELLIPSIS);
    drawLabel(deviceContext, selectedFont_, kText, selected(),
              RECT{18, 32, client.right - 18, 75},
              DT_LEFT | DT_SINGLELINE | DT_VCENTER | DT_END_ELLIPSIS);

    solidFill(deviceContext, RECT{12, 78, client.right - 12, 79}, kDivider);

    const std::size_t first = pageStart();
    const std::size_t visibleItems =
        (std::min)(kCandidatesPerPage, candidates_.size() - first);
    for (std::size_t row = 0; row < visibleItems; ++row) {
        const std::size_t index = first + row;
        const int top = kHeaderHeight + static_cast<int>(row) * kItemHeight;
        const bool active = index == selectedIndex_;
        const bool hovered = index == hoveredIndex_;
        RECT item{8, top + 1, client.right - 8, top + kItemHeight - 1};
        if (active) {
            roundedFill(deviceContext, item, kAccentSoft);
            solidFill(deviceContext, RECT{8, top + 9, 11, top + 29}, kAccent);
        } else if (hovered) {
            roundedFill(deviceContext, item, kHover);
        }

        const std::wstring number = std::to_wstring(row + 1);
        RECT numberBadge{17, top + 8, 41, top + 31};
        if (active) {
            roundedFill(deviceContext, numberBadge, kAccent, 10);
        }
        drawLabel(deviceContext, smallFont_, active ? RGB(255, 255, 255) : kMuted, number,
                  numberBadge, DT_CENTER | DT_SINGLELINE | DT_VCENTER);
        drawLabel(deviceContext, font_, active ? kAccentDark : kText, candidates_[index],
                  RECT{53, top, client.right - 16, top + kItemHeight},
                  DT_LEFT | DT_SINGLELINE | DT_VCENTER | DT_END_ELLIPSIS);
    }

    const int footerTop = height_ - kFooterHeight;
    solidFill(deviceContext, RECT{12, footerTop, client.right - 12, footerTop + 1}, kDivider);
    const std::size_t last = first + visibleItems;
    const std::wstring pageText = L"PAGE " + std::to_wstring(currentPage() + 1) + L" / " +
                                  std::to_wstring(pageCount()) + L"   " +
                                  std::to_wstring(first + 1) + L"-" +
                                  std::to_wstring(last) + L" / " +
                                  std::to_wstring(candidates_.size());
    drawLabel(deviceContext, smallFont_, kMuted, pageText,
              RECT{17, footerTop + 8, 185, footerTop + 42},
              DT_LEFT | DT_SINGLELINE | DT_VCENTER | DT_END_ELLIPSIS);

    const bool hasNextPage = currentPage() + 1 < pageCount();
    drawLabel(deviceContext, smallFont_, kMuted,
              hasNextPage ? L"PgDn  More" : L"PgUp  Back",
              RECT{175, footerTop + 8, client.right - 116, footerTop + 42},
              DT_CENTER | DT_SINGLELINE | DT_VCENTER | DT_END_ELLIPSIS);

    RECT commitButton{client.right - 110, footerTop + 9, client.right - 13, footerTop + 39};
    roundedFill(deviceContext, commitButton, kAccent, 11);
    drawLabel(deviceContext, boldFont_, RGB(255, 255, 255), L"F12  Commit", commitButton,
              DT_CENTER | DT_SINGLELINE | DT_VCENTER);

    EndPaint(window, &paint);
}

void CandidateWindow::updateHover(int y) {
    std::size_t index = kNoIndex;
    if (y >= kHeaderHeight && y < height_ - kFooterHeight) {
        const std::size_t row = static_cast<std::size_t>(y - kHeaderHeight) / kItemHeight;
        const std::size_t candidate = pageStart() + row;
        if (row < kCandidatesPerPage && candidate < candidates_.size()) {
            index = candidate;
        }
    }
    if (hoveredIndex_ != index) {
        hoveredIndex_ = index;
        invalidate();
    }
}

LRESULT CALLBACK CandidateWindow::windowProc(HWND window, UINT message, WPARAM wParam,
                                             LPARAM lParam) {
    CandidateWindow* self = nullptr;
    if (message == WM_NCCREATE) {
        const auto* create = reinterpret_cast<CREATESTRUCTW*>(lParam);
        self = static_cast<CandidateWindow*>(create->lpCreateParams);
        SetWindowLongPtrW(window, GWLP_USERDATA, reinterpret_cast<LONG_PTR>(self));
    } else {
        self = reinterpret_cast<CandidateWindow*>(GetWindowLongPtrW(window, GWLP_USERDATA));
    }

    if (self != nullptr) {
        return self->handleMessage(window, message, wParam, lParam);
    }
    return DefWindowProcW(window, message, wParam, lParam);
}

LRESULT CandidateWindow::handleMessage(HWND window, UINT message, WPARAM wParam, LPARAM lParam) {
    switch (message) {
    case WM_PAINT:
        paint(window);
        return 0;
    case WM_ERASEBKGND:
        return 1;
    case WM_MOUSEACTIVATE:
        return MA_NOACTIVATE;
    case WM_MOUSEMOVE: {
        if (!trackingMouse_) {
            TRACKMOUSEEVENT tracking{sizeof(tracking), TME_LEAVE, window, 0};
            trackingMouse_ = TrackMouseEvent(&tracking) != FALSE;
        }
        updateHover(GET_Y_LPARAM(lParam));
        return 0;
    }
    case WM_MOUSELEAVE:
        trackingMouse_ = false;
        hoveredIndex_ = kNoIndex;
        invalidate();
        return 0;
    case WM_LBUTTONUP: {
        const auto y = GET_Y_LPARAM(lParam);
        if (y >= kHeaderHeight && y < height_ - kFooterHeight) {
            const std::size_t row = static_cast<std::size_t>(y - kHeaderHeight) / kItemHeight;
            const std::size_t index = pageStart() + row;
            if (row < kCandidatesPerPage && index < candidates_.size()) {
                select(index);
                if (callback_) {
                    try {
                        callback_(index);
                    } catch (...) {
                        // Candidate activation must not unwind through a window procedure.
                    }
                }
            }
        }
        return 0;
    }
    case WM_NCDESTROY:
        SetWindowLongPtrW(window, GWLP_USERDATA, 0);
        window_ = nullptr;
        visible_ = false;
        trackingMouse_ = false;
        return 0;
    default:
        return DefWindowProcW(window, message, wParam, lParam);
    }
}

} // namespace lekho::win
