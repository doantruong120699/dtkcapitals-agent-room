# Design — Nâng cấp Chatbot Hỏi đáp Chứng khoán

## Kiến trúc mục tiêu

Luồng 1 pass, tool-calling thật:

```
user_input + history
      ↓
LLM (gpt-4o-mini, tool-calling) ── chọn & gọi tool(s) ──▶ service/ORM Django
      ↓ (nhận kết quả JSON)
LLM soạn câu trả lời ──▶ stream token thẳng về FE (giữ SSE event types cũ)
      ↓
ChatHistoryService.create_user_message / create_bot_message
```

Thay thế: `AgentController` (router LLM cứng) + `StockAgent/GoldAgent/ExchangeAgent` (ReAct) + `Text2SQL` + `sql_tool` ở luồng chính.

## Nguyên tắc

1. **Một pass**: dùng OpenAI tool-calling; LLM tự chọn tool, không có LLM thứ hai "viết lại".
2. **Tool = service Django/ORM**, không SQL thô. Mỗi tool: input Pydantic, output JSON gọn, xử lý "không có dữ liệu" tường minh (không bịa số).
3. **Bỏ router LLM cứng**; model tự chọn tool theo `description`.
4. **Giữ contract**: SSE event types và API `POST /api/chat/`, models lịch sử không đổi → FE không phải sửa.
5. **An toàn**: không chạy SQL do LLM sinh ở luồng chính. (Nếu sau này cần Text2SQL, đặt sau read-only role + allowlist bảng + LIMIT bắt buộc + timeout.)

## Bộ tool (mapping phạm vi → nguồn dữ liệu)

| Tool | Service/Model tái dùng | Bảng |
|------|------------------------|------|
| `search_symbol(query)` | `datafeed.GlobalSearchService` | `stock_symbols`, `company` |
| `get_stock_quote(symbol)` | `stocks` + worker giá | `stock_latest_prices`, `stock_foreign_room_data` |
| `get_price_history(symbol, range)` | `datafeed.HistoricalPriceService` | `stock_price_history` |
| `get_financials(symbol)` | `stocks/valuation/metrics.py` | `stock_financial_indicator`, `company_cash_dividend` |
| `get_company_profile(symbol)` | `stocks` services | `company`, `officer`, `shareholder`, `sub_company` |
| `get_market_index(index, range)` | `markets.MarketIndexService` | `market_index`, `market_index_history` |
| `get_gold_price()` | `markets.GoldPriceService` | `gold_price_history`, `gold_brand_product` |
| `get_exchange_rate(pair)` | `markets.ExchangeRateService` | (markets) |
| `get_recommendations(symbol?)` | `stock_trading` services | `investment_recommendation`, `valuation_stock` |
| `get_news(topic?, symbol?)` | `blogs` services | `New` |

## Quyết định kỹ thuật

- **Tool layer**: đặt trong `chatbot/agents/tools/` (mỗi tool một hàm + JSON schema OpenAI), gọi service tầng trên — không truy cập psycopg2 trực tiếp.
- **Orchestrator mới**: `chatbot/agents/assistant.py` thay `controller.py` ở luồng chính; nhận history + user_input, chạy vòng tool-calling, trả generator token để handler stream.
- **Khởi tạo 1 lần**: instance tool/assistant ở module-level hoặc cache, không tạo mỗi request (sửa Q5).
- **Streaming**: `ChatStreamingResponseHandler` gọi assistant, bỏ `time.sleep`, giữ nguyên format `data: {json}\n\n`.
- **Model**: `gpt-4o-mini` cho cả tool-calling và soạn câu trả lời.
- **Disclaimer**: giữ trong system prompt ("thông tin tham khảo, không phải lời khuyên đầu tư"); ghi rõ mốc thời gian dữ liệu giá ("tính đến HH:MM").

## Rủi ro

- Giá CP cập nhật mỗi 30’ trong giờ giao dịch → tool quote phải kèm timestamp.
- Một số service (`ExchangeRateService`) cần xác minh đã có dữ liệu thật; nếu chưa, bổ sung nguồn crawl trước khi bật tool.
- Tool-calling nhiều bước có thể tốn token → giới hạn số vòng gọi tool (vd ≤ 4) và log chi phí.
