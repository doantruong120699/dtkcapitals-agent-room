# Tasks — Công cụ phân tích chatbot

## Phase 1 — Tool phân tích ✅ DONE (BE 37046d1)
- [x] T1.1 `analysis_tools.py`: `get_technical_analysis` (MA/EMA/RSI/MACD/Bollinger + tín hiệu).
- [x] T1.2 `screen_stocks` — DISTINCT ON latest financial + lọc P/E/P/B/ROE/vốn hóa/sàn/ngành.
- [x] T1.3 `compare_stocks` — so sánh ngang ≤5 mã.
- [x] T1.4 `get_foreign_flow` — net mua/bán ròng khối ngoại.
- [x] T1.5 Đăng ký registry + `SYSTEM_MESSAGE`.
- [x] T1.6 Unit test (6 test) — tổng 22 pass.

## Phase 2 — Biểu đồ trong chat ✅ DONE (BE e5e3448, FE fdb2cef)
- [x] T2.1 Cú pháp khối ```chart {json}``` trong câu trả lời (không đổi SSE).
- [x] T2.2 FE `ChatChart` + `MarkdownMessage` tách block & vẽ bằng LineChart + API giá; assistant được hướng dẫn phát khối chart.

## Phase 3 — Cảnh báo & watchlist ✅ DONE backend (BE 82fb9f2)
- [x] T3.1 Model `WatchlistItem`, `PriceAlert` (+ migration 0002).
- [x] T3.2 Chatbot tools user-scoped (add/remove/get watchlist; create/list/delete alert) — quản lý qua hội thoại.
- [x] T3.3 Celery task `check_price_alerts_task` (beat */15 giờ GD) đánh giá & đánh dấu triggered.
- [x] T3.4 Unit test (7 test) — tổng 29 pass.

## Phase 3 — còn lại (làm sau, nếu cần)
- [ ] FE dashboard quản lý watchlist + cảnh báo (hiện quản lý qua chat).
- [ ] Giao notification thật (email/push/WebSocket) khi alert triggered — hiện đang log.
- [ ] Daily digest danh mục theo dõi.
