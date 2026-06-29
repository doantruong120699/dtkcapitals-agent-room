# Proposal — Bổ sung công cụ phân tích cho chatbot chứng khoán

## Why

Chatbot hiện trả lời tra cứu (giá, chỉ số, vàng, tỷ giá, tin tức, khuyến nghị) nhưng **chưa "phân tích"**: không có phân tích kỹ thuật, không sàng lọc, không so sánh ngang ngành, không đọc dòng tiền khối ngoại. Đây là các năng lực lõi của một bot phân tích chứng khoán, và **dữ liệu đã có sẵn** trong DB (`stock_price_history`, `stock_financial_indicator`, `industry_icb`, foreign room) — chỉ cần thêm tool tính toán, không cần migration.

## What Changes

Thêm 4 tool vào tool-layer của assistant (single-pass tool-calling đã có):
- `get_technical_analysis(symbol, days)` — MA/EMA, RSI(14), MACD, Bollinger, hỗ trợ/kháng cự, xu hướng + tín hiệu, tính từ `stock_price_history`.
- `screen_stocks(...)` — sàng lọc theo P/E, P/B, ROE, vốn hóa, sàn, ngành.
- `compare_stocks(symbols)` — so sánh ngang nhiều mã (định giá + chỉ số + giá).
- `get_foreign_flow(symbol, days)` — mua/bán ròng khối ngoại theo ngày + tổng.

Cập nhật system prompt để assistant biết dùng các tool mới. Thêm unit test.

## Impact

- Affected (BE): `chatbot/agents/tools/` (thêm `analysis_tools.py`), `chatbot/agents/tools/__init__.py`, `chatbot/agents/assistant.py` (prompt), `chatbot/tests/`.
- Reuse: `stocks` models (`StockPriceHistory`, `StockFinancialIndicator`, `Stock`), `pandas` (đã là dependency).
- **Không** migration, **không** đổi FE, **không** đổi SSE contract.
- Out of scope (spec làm phase sau): biểu đồ render trong chat, cảnh báo/watchlist (cần model + Celery + FE), backtest.
