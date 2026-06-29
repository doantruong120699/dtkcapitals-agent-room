# Proposal — Nâng cấp Chatbot Hỏi đáp Chứng khoán

## Why

Chatbot hiện tại (`tdk-capital-be/chatbot/`) mới ở mức prototype: routing + FE chạy thật nhưng tầng dữ liệu hoặc giả lập hoặc rất hạn chế, nên không trả lời đúng phần lớn câu hỏi trong phạm vi mong muốn. Chi tiết đánh giá: `docs/chatbot-assessment-proposal.md`.

Các lỗi chặn tính đúng đắn:
- **C1** — `GoldAgent`/`ExchangeAgent` hardcode (`gold_data=None`, `usd_vnd=26000`) → giá vàng/tỷ giá là số giả.
- **C2** — `Text2SQL` chỉ biết 1 bảng `stock_symbols`, mù với ~14 bảng còn lại (giá lịch sử, chỉ số tài chính, cổ đông, công ty, VN-Index, vàng, tỷ giá).
- **C3** — chạy SQL thô do LLM sinh, không read-only/allowlist/LIMIT → rủi ro an toàn.
- **C4** — kết nối DB bằng `psycopg2` riêng, vòng qua Django ORM.

Dữ liệu cho toàn bộ phạm vi **đã có sẵn** trong DB + service (`stocks`, `markets`, `datafeed`, `blogs`, `stock_trading`) — chatbot chỉ cần khai thác đúng nguồn.

## What Changes

- Chuyển luồng xử lý từ **two-pass (ReAct → LLM viết lại)** sang **tool-calling 1 pass** (OpenAI tool calling, `gpt-4o-mini`).
- Thay `Text2SQL`/SQL thô bằng **bộ tool gọi service Django/ORM** trả JSON chuẩn hoá.
- Sửa `GoldAgent`/`ExchangeAgent` cắm vào service thật (`GoldPriceService`, `ExchangeRateService`).
- Mở rộng phạm vi tool: giá CP & lịch sử OHLCV, chỉ số tài chính, vàng & tỷ giá, công ty/cổ đông, VN-Index/chỉ số thị trường, tin tức, khuyến nghị.
- Bỏ `time.sleep` mỗi token; khởi tạo controller/tool một lần; nâng model.
- **Giữ nguyên** FE (`tdk-capital-fe/.../chatbot`), lớp lịch sử (`ChatHistory`/`Message`), và giao thức SSE (`start / add_message_token / add_user_message_id / add_bot_message_id / end / end_by_error`).

## Impact

- Affected (BE): `chatbot/agents/*`, `chatbot/services/chat_streaming_response_handler.py`, `chatbot/views/chat.py` (tối thiểu).
- Reuse (BE): `stocks`, `markets`, `datafeed`, `blogs`, `stock_trading` services & models.
- Affected (FE): **không** (giữ contract SSE) — chỉ kiểm thử lại.
- Out of scope: thay nhà cung cấp LLM (giữ OpenAI), thay đổi UI chat, realtime websocket.
