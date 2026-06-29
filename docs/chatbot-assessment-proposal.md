# Đánh giá & Đề xuất — Chatbot Hỏi đáp Chứng khoán (DTK Capital)

> Phạm vi mong muốn: giá CP & lịch sử, phân tích/chỉ số tài chính, vàng & tỷ giá, tin tức & khuyến nghị, thông tin công ty/cổ đông, VN-Index/chỉ số thị trường.
> Trạng thái: **đã có sẵn một chatbot dạng prototype** — cần nâng cấp, không cần làm lại từ đầu.

---

## 1. Hiện trạng (what exists today)

### Backend — `tdk-capital-be/chatbot/`
- **API**: `POST /api/chat/` — streaming SSE, yêu cầu JWT. Body `{ chat_id, user_input }`.
- **Lịch sử chat**: model `ChatHistory` + `Message` (UUID, self-referential). API `GET/DELETE /api/chat/chat-history[/<uuid>]`.
- **Luồng xử lý** (`ChatStreamingResponseHandler`):
  1. `AgentController` định tuyến câu hỏi → 1 trong 3 agent (router = GPT‑3.5‑turbo + keyword fallback).
  2. Agent (ReAct) chạy tool → trả ra một chuỗi kết quả.
  3. **LLM thứ 2** (gpt‑4o‑mini) viết lại kết quả thành câu trả lời và stream về FE (kèm `time.sleep(0.1)`/token).
- **Agents** (LangChain ReAct):
  - `StockAgent` → 3 tool, tất cả đi qua `Text2SQL` (NL → SQL thô → chạy trên Postgres).
  - `GoldAgent`, `ExchangeAgent` → tool sinh chuỗi kết quả.

### Frontend — `tdk-capital-fe/src/components/chatbot/` + `app/(dashboard)/chat/[[...chat_uuid]]`
- Trang chat hoàn chỉnh: `ChatBotPanel`, `ChatInput`, `BotMessage`/`UserMessage`, `ChatBotSidebarHistory`, `WelcomePanel`, `ThinkingIndicator`, `CopyButton`, `messageReducer` (xử lý SSE token). → **FE coi như đã ổn**, không phải mối lo chính.

---

## 2. Đánh giá chi tiết

### 🟢 Điểm mạnh
- FE chat đầy đủ, có streaming + lịch sử + UX cơ bản tốt.
- Tách lớp rõ (views/services/agents), có lưu lịch sử hội thoại.
- Dữ liệu nền **rất giàu** đã có sẵn trong DB (xem §3) — chatbot chỉ chưa khai thác.

### 🔴 Vấn đề nghiêm trọng (chặn tính đúng đắn)

| # | Vấn đề | Bằng chứng | Hậu quả |
|---|--------|-----------|---------|
| C1 | **Gold/Exchange agent là vỏ rỗng** | `gold_agent.py`: `gold_data = None`; `exchange_agent.py`: `usd_vnd = 26000` hardcode | Hỏi giá vàng / tỷ giá → trả số **giả** hoặc "không lấy được dữ liệu", dù bảng `gold_price_history` có thật |
| C2 | **Text2SQL mù với ~14 bảng** | `config/database_metadata.json` chỉ khai báo 1 bảng `stock_symbols` + 1 phần cột, `relationships: []` | Không trả lời được: giá lịch sử (OHLCV), P/E·ROE·cổ tức, cổ đông, công ty, VN‑Index, vàng, tỷ giá |
| C3 | **Chạy SQL thô do LLM sinh, không guard** | `sql_tool.execute_sql_query` chạy thẳng query; không chặn `DROP/UPDATE/DELETE`, không read‑only, không LIMIT | Rủi ro an toàn dữ liệu + truy vấn nặng làm chậm/khoá DB |
| C4 | **Kết nối DB ngoài Django ORM** | `psycopg2.connect(os.getenv(...))` riêng trong `sql_tool.py` | Trùng config, bỏ qua soft‑delete/permission của ORM, dễ lệch môi trường |

### 🟠 Vấn đề về chất lượng/chi phí

| # | Vấn đề | Bằng chứng | Hậu quả |
|---|--------|-----------|---------|
| Q1 | **Kiến trúc two‑pass lãng phí** | handler gọi agent xong lại nhờ LLM #2 viết lại | Gấp đôi token + độ trễ; "streaming" chỉ là viết lại, không phản ánh suy luận thật |
| Q2 | **`time.sleep(0.1)` mỗi token** | `chat_streaming_response_handler.py:115` | Cố tình làm chậm; câu trả lời dài → trễ vài giây vô ích |
| Q3 | **Model cũ/lẫn lộn** | router & một số agent `gpt-3.5-turbo`; final `gpt-4o-mini` | Chất lượng định tuyến/suy luận kém hơn cần thiết |
| Q4 | **Định tuyến cứng 3 nhánh** | `controller.py` chỉ STOCK/GOLD/EXCHANGE, default → stock | Câu hỏi tin tức, khuyến nghị, công ty/cổ đông, VN‑Index, hoặc chào hỏi/đa chủ đề → định tuyến sai |
| Q5 | **Khởi tạo agent mỗi request** | `ChatStreamingResponseHandler.__init__` tạo `AgentController()` (mở kết nối DB) mỗi lần | Lãng phí, mở connection lặp lại |
| Q6 | **Router prompt tự mâu thuẫn** | hướng dẫn "nếu không chắc chọn STOCK" nhưng vẫn ưu tiên STOCK > GOLD > EXCHANGE | Lệch về stock, gold/exchange ít được chọn |

**Kết luận đánh giá:** routing + FE chạy được, nhưng **tầng dữ liệu phần lớn là prototype** (stub hoặc hạn chế). Để đạt phạm vi mong muốn, trọng tâm là **xây lại tầng tool/dữ liệu** và **đơn giản hoá luồng xử lý**, giữ nguyên FE và lớp lịch sử.

---

## 3. Dữ liệu đã có sẵn (chatbot nên khai thác)

| Chủ đề trong phạm vi | Bảng / Model có sẵn | Service tái dùng được |
|---|---|---|
| Mã CP, công ty phát hành | `stock_symbols` (`Stock`), `company` | `stocks` services |
| Giá hiện tại | `stock_latest_prices`, `stock_foreign_room_data` | worker `get_stock_prices`, SSI |
| Giá lịch sử (OHLCV) | `stock_price_history` | `datafeed` `HistoricalPriceService` |
| Chỉ số tài chính (P/E, ROE, cổ tức) | `stock_financial_indicator`, `company_cash_dividend` | `stocks/valuation/metrics.py` |
| Cổ đông / lãnh đạo / công ty con | `shareholder`, `shareholder_summary`, `officer`, `sub_company` | `stocks` services |
| Ngành | `industry_icb` | — |
| VN‑Index / HNX / UPCOM | `market_index`, `market_index_history` | `markets` `MarketIndexService` |
| Vàng (SJC, thế giới) | `gold_brand`, `gold_brand_product`, `gold_price_history` | `markets` `GoldPriceService` |
| Tỷ giá USD/VND | `markets` (ExchangeRateService) | `markets` `ExchangeRateService` |
| Tin tức | `blogs` `New` + `CrawlArticleService` | `blogs` services |
| Khuyến nghị đầu tư | `investment_recommendation`, `valuation_stock` | `stock_trading` services |
| Tìm kiếm chéo | — | `datafeed` `GlobalSearchService` |

> Điểm mấu chốt: **gần như mọi thứ trong phạm vi đều đã có dữ liệu + service**. Chatbot chỉ cần "cắm" vào đúng nguồn thay vì SQL thô/stub.

---

## 4. Đề xuất kiến trúc

### 4.1. Nguyên tắc
1. **Một pass, function/tool‑calling thật** (OpenAI tool calling thay cho ReAct two‑pass). LLM tự quyết gọi tool nào, nhận kết quả có cấu trúc, rồi soạn câu trả lời + stream trực tiếp.
2. **Tool = service Django, không SQL thô.** Mỗi tool gọi service/ORM hiện có (§3), trả JSON đã chuẩn hoá. Bỏ `Text2SQL` + `sql_tool` ở luồng chính (nếu cần giữ Text2SQL, đặt sau lớp read‑only + allowlist bảng + LIMIT bắt buộc).
3. **Bỏ router LLM cứng**; để model tự chọn tool theo mô tả. Giữ keyword chỉ như tín hiệu phụ (tuỳ chọn).
4. **Tái dùng FE + lớp lịch sử + giao thức SSE** hiện tại (giữ event types `start / add_message_token / add_user_message_id / add_bot_message_id / end / end_by_error` để không phải sửa FE).

### 4.2. Bộ tool đề xuất (theo phạm vi)
```
search_symbol(query)               → tìm mã CP/công ty (GlobalSearchService)
get_stock_quote(symbol)            → giá hiện tại + thay đổi (stock_latest_prices)
get_price_history(symbol, range)   → OHLCV (HistoricalPriceService)
get_financials(symbol)             → P/E, ROE, cổ tức, BCTC (financial_indicator + valuation)
get_company_profile(symbol)        → hồ sơ, ngành, lãnh đạo, cổ đông
get_market_index(index, range)     → VN-Index/HNX/UPCOM (MarketIndexService)
get_gold_price()                   → SJC + thế giới (GoldPriceService) — thay stub C1
get_exchange_rate(pair)            → USD/VND… (ExchangeRateService) — thay stub C1
get_recommendations(symbol?)       → khuyến nghị đầu tư (stock_trading)
get_news(topic?, symbol?)          → tin tức mới nhất (blogs/New)
```
Mỗi tool: input Pydantic, output JSON gọn, có xử lý "không có dữ liệu" rõ ràng (không bịa).

### 4.3. Luồng mới (1 pass)
```
user_input + history
      ↓
LLM (tool-calling, gpt-4o / gpt-4o-mini) ── chọn & gọi tool(s) ──▶ service/ORM
      ↓ (nhận kết quả JSON)
LLM soạn câu trả lời ──▶ stream token thẳng về FE (bỏ sleep)
      ↓
lưu user + bot message (giữ nguyên ChatHistoryService)
```

---

## 5. Lộ trình đề xuất (ưu tiên giá trị/effort)

**Phase 0 — Quick wins (rủi ro thấp, không đổi kiến trúc)**
- Bỏ `time.sleep(0.1)` (Q2); nâng model router/agent (Q3); khởi tạo `AgentController` 1 lần (Q5).
- Thêm guard read‑only + allowlist + `LIMIT` cho `execute_sql_query` (C3).

**Phase 1 — Sửa dữ liệu sai (giá trị cao nhất)**
- Cắm `GoldAgent`/`ExchangeAgent` vào `GoldPriceService`/`ExchangeRateService` thật (C1).
- Mở rộng `database_metadata.json` đủ các bảng trong §3 **hoặc** thay tool stock bằng service ORM (C2).

**Phase 2 — Đổi kiến trúc sang tool‑calling 1 pass**
- Viết bộ tool §4.2 bằng service Django; thay luồng two‑pass; bỏ ReAct/Text2SQL ở luồng chính (C4, Q1, Q4).
- Giữ SSE contract để FE không phải sửa.

**Phase 3 — Mở rộng phạm vi**
- Thêm tool tin tức, khuyến nghị, công ty/cổ đông, VN‑Index; tinh chỉnh prompt hệ thống + disclaimer đầu tư.

**Phase 4 — Hoàn thiện**
- Test (unit cho tool + E2E chat FE), logging/quan sát chi phí token, rate‑limit, cache giá/tỷ giá.

---

## 6. Rủi ro & lưu ý
- **An toàn dữ liệu**: ưu tiên bỏ SQL thô do LLM sinh; nếu giữ, bắt buộc read‑only role + allowlist + timeout.
- **Tính chính xác/realtime**: giá CP cập nhật 30’ trong giờ giao dịch (worker) — chatbot nên nói rõ "tính đến HH:MM".
- **Tuân thủ**: luôn kèm disclaimer "thông tin tham khảo, không phải lời khuyên đầu tư" (system prompt đã có, giữ lại).
- **Chi phí**: bỏ two‑pass giảm ~50% token cho mỗi lượt.

---

## 7. Quyết định cần bạn chốt trước khi code
1. **Đổi kiến trúc sang tool‑calling 1 pass** (đề xuất) hay **giữ ReAct, chỉ vá dữ liệu**?
2. **Bỏ hẳn Text2SQL/SQL thô** (đề xuất) hay giữ lại có guard?
3. Model dùng cho chatbot: `gpt-4o-mini` (rẻ) hay `gpt-4o` (chất lượng cao hơn)? *(Lưu ý: hạ tầng hiện chạy OpenAI; nếu muốn cân nhắc Claude cho chất lượng/độ ổn định tool‑calling, có thể bàn riêng.)*
4. Thứ tự ưu tiên phạm vi để làm trước (vd: giá CP + vàng/tỷ giá trước, tin tức/khuyến nghị sau)?
```
```
