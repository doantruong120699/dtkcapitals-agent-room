# Tasks — Nâng cấp Chatbot Hỏi đáp Chứng khoán

> Tất cả ở backend `tdk-capital-be`. FE không đổi (chỉ E2E lại). Mỗi task self-contained.

## Phase 0 — Quick wins (không đổi kiến trúc) ✅ DONE
- [x] T0.1 Bỏ `time.sleep(self.DELAY_TIME)` trong `chatbot/services/chat_streaming_response_handler.py` (Q2).
- [x] T0.2 Khởi tạo `AgentController` một lần (singleton `get_agent_controller()`), không tạo mỗi request (Q5).
- [x] T0.3 Thêm guard read-only cho `chatbot/agents/utils/sql_tool.py`: `_sanitize_sql` chỉ cho SELECT/WITH, chặn ghi/DDL, ép `LIMIT 200`, set `statement_timeout` + read-only transaction (C3).

## Phase 1 — Sửa dữ liệu giả (giá trị cao nhất) ✅ DONE
- [x] T1.1 Cắm `GoldAgent` vào `markets.GoldPriceService.get_gold_price_overview()` (SJC miếng/nhẫn + vàng thế giới thật, quy đổi oz↔lượng) — bỏ `gold_data=None` (C1).
- [x] T1.2 Cắm `ExchangeAgent` vào `markets.ExchangeRateService.get_exchange_rate()` với parser chịu cả 2 shape (Vietcombank + Simplize) — bỏ `usd_vnd=26000` hardcode (C1).
- [x] T1.3 Mở rộng `database_metadata.json` đủ 7 bảng (stock_symbols, stock_latest_prices, stock_price_history, stock_financial_indicator, company, market_index, market_index_history) + relationships; đổi tool `get_stock_symbols`→`query_stock_data`, sửa bug `if df:` (C2).

## Phase 2 — Kiến trúc tool-calling 1 pass ✅ DONE
- [x] T2.1 Tạo `chatbot/agents/tools/` — khung tool + JSON schema OpenAI + `dispatch_tool()`; mỗi tool gọi service/ORM Django, output JSON, xử lý "no data".
- [x] T2.2 Tool nhóm chứng khoán (`tools/stock_tools.py`): `search_symbol`, `get_stock_quote`, `get_price_history`, `get_financials`, `get_company_profile`.
- [x] T2.3 Tool nhóm thị trường (`tools/market_tools.py`): `get_market_index`, `get_gold_price`, `get_exchange_rate`.
- [x] T2.4 Orchestrator `chatbot/agents/assistant.py` (tool-calling loop ≤4 vòng, generator token, singleton `get_assistant()`); system prompt + disclaimer + mốc thời gian.
- [x] T2.5 Đổi `ChatStreamingResponseHandler` sang assistant 1 pass; bỏ two-pass; giữ nguyên SSE event types.
- [x] T2.6 Gỡ `controller.py`/`stock_agent.py`/`gold_agent.py`/`exchange_agent.py`/`text2sql.py`/`utils/sql_tool.py` + `config/database_metadata.json` (C4) — không còn LLM-SQL.

## Phase 3 — Mở rộng phạm vi ✅ DONE
- [x] T3.1 Tool `get_news(topic?, limit)` qua `blogs.New` (`tools/news_tools.py`).
- [x] T3.2 Tool `get_recommendations(symbol?, limit)` qua `stock_trading.InvestmentRecommendation`.
- [x] T3.3 System prompt đa chủ đề (chào hỏi/ngoài phạm vi không gọi tool; ưu tiên tool cho số liệu) trong `assistant.py`.

## Phase 4 — Hoàn thiện & kiểm thử
- [x] T4.1 Unit test tool (`chatbot/tests/test_tools.py`): helper no-DB, mock service (gold/exchange), ORM (stock/index). Chạy: `python manage.py test chatbot`.
- [ ] T4.2 E2E (Playwright) luồng chat FE — **cần stack chạy thật + FE**; chưa thực hiện (xem ghi chú).
- [x] T4.3 Logging token usage trong assistant + giới hạn ≤4 vòng tool; cập nhật `tdk-capital-be/CLAUDE.md`.
