# DTK Capital — Tài liệu Chatbot Phân tích Chứng khoán

> Tài liệu mô tả toàn bộ chức năng của trợ lý AI (chatbot) DTK Capital: kiến trúc, công cụ (tools), API, biểu đồ, danh mục theo dõi, cảnh báo giá và thông báo.
>
> Repo liên quan: `tdk-capital-be` (Django) · `tdk-capital-fe` (Next.js).

---

## 1. Tổng quan

Trợ lý "DTK Capital Assistant" trả lời hỏi-đáp và **phân tích** thị trường chứng khoán Việt Nam: giá, chỉ số tài chính, vàng, tỷ giá, VN-Index, tin tức, khuyến nghị, phân tích kỹ thuật, sàng lọc, so sánh, dòng tiền khối ngoại; quản lý danh mục theo dõi và cảnh báo giá; biểu đồ giá ngay trong khung chat.

**Đặc điểm kỹ thuật:**
- Kiến trúc **single-pass tool-calling** (OpenAI `gpt-4o-mini`): LLM tự chọn công cụ, lấy dữ liệu thật từ DB/service, rồi soạn câu trả lời và **stream** về giao diện.
- Trả lời **markdown** (đậm, danh sách, bảng) + **biểu đồ** + hiệu ứng **gõ chữ** (typewriter).
- **Không bịa số liệu**: mọi con số đến từ công cụ; thiếu dữ liệu thì nói rõ.
- Luôn kèm **disclaimer**: thông tin chỉ mang tính tham khảo, không phải lời khuyên đầu tư.

---

## 2. Kiến trúc

```
Người dùng (FE chat)
      │  POST /api/chat  (SSE stream)
      ▼
ChatStreamingResponseHandler        (chatbot/services/)
      │  gọi
      ▼
StockAssistant.stream()             (chatbot/agents/assistant.py)
      │  vòng lặp tool-calling (≤ 4 vòng)
      ├──────────────► dispatch_tool(name, args, user_id)   (chatbot/agents/tools/__init__.py)
      │                      │  gọi service/ORM Django
      │                      ▼
      │                 stocks / markets / blogs / stock_trading  (trả JSON)
      ▼
LLM soạn câu trả lời cuối ──► stream token ──► SSE ──► FE render (markdown + chart + typewriter)
```

**Luồng xử lý 1 lượt chat:**
1. FE gọi `POST /api/chat` (SSE), body `{ chat_id, user_input }`.
2. Handler nạp lịch sử hội thoại, gọi `StockAssistant.stream(history, user_input, user_id)`.
3. Assistant gửi câu hỏi + danh sách công cụ cho LLM (`tool_choice="auto"`).
4. Nếu LLM yêu cầu gọi công cụ → `dispatch_tool` chạy hàm tương ứng (ORM/service) → trả JSON → lặp lại (tối đa 4 vòng).
5. Khi không còn công cụ → LLM stream câu trả lời cuối; handler đẩy từng token qua SSE.
6. Lưu tin nhắn người dùng + bot vào DB; ghi log token usage.

**Mô hình & cấu hình:**
- Model: `gpt-4o-mini` (đặt ở `StockAssistant`).
- Giới hạn vòng tool: `MAX_TOOL_ROUNDS = 4`.
- Instance assistant dùng lại (singleton `get_assistant()`).

---

## 3. API

Tất cả endpoint yêu cầu JWT (`Authorization: Bearer <token>`), mount dưới tiền tố `/api/`.

### 3.1. Chat
| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/api/chat` | Chat streaming (SSE). Body: `{ chat_id, user_input }` |
| GET | `/api/chat-history` | Danh sách phiên chat |
| GET | `/api/chat-history/<uuid>` | Chi tiết 1 phiên (kèm messages) |
| DELETE | `/api/chat-history/<uuid>` | Xóa phiên chat |

**Các sự kiện SSE** (`data: {json}\n\n`):
`start` · `add_message_token` · `add_user_message_id` · `add_bot_message_id` · `end` · `end_by_error`.

### 3.2. Danh mục theo dõi (Watchlist)
| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/watchlist` | Danh sách mã đang theo dõi |
| POST | `/api/watchlist` | Thêm mã. Body: `{ "stock": "FPT" }` |
| DELETE | `/api/watchlist/<id>` | Xóa khỏi danh mục |

### 3.3. Cảnh báo giá (Price Alerts)
| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/price-alerts` | Danh sách cảnh báo |
| POST | `/api/price-alerts` | Tạo cảnh báo. Body: `{ "stock": "MWG", "condition": "ABOVE", "target_price": 60000 }` |
| DELETE | `/api/price-alerts/<id>` | Xóa cảnh báo |

`condition`: `ABOVE` (lên trên) hoặc `BELOW` (xuống dưới).

### 3.4. Thông báo (Notifications)
| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/notifications` | Danh sách thông báo |
| GET | `/api/notifications/unread-count` | Số thông báo chưa đọc `{ count }` |
| POST | `/api/notifications/<id>/read` | Đánh dấu 1 thông báo đã đọc |
| POST | `/api/notifications/read-all` | Đánh dấu tất cả đã đọc |

Tất cả dữ liệu watchlist/alert/notification đều **giới hạn theo người dùng** (user-scoped).

---

## 4. Danh mục công cụ (Tools)

Công cụ định nghĩa trong `chatbot/agents/tools/`. LLM tự chọn theo nội dung câu hỏi.

### 4.1. Cổ phiếu — `stock_tools.py`
| Tool | Tham số | Mô tả |
|------|---------|-------|
| `search_symbol` | `query` | Tìm mã/công ty theo mã hoặc tên |
| `get_stock_quote` | `symbol` | Giá gần nhất (khớp, thay đổi, KL, trần/sàn) |
| `get_price_history` | `symbol`, `days=30` | Lịch sử OHLCV theo ngày |
| `get_financials` | `symbol` | P/E, P/B, ROE, ROA, EPS, cổ tức, vốn hóa, doanh thu, lợi nhuận |
| `get_company_profile` | `symbol` | Hồ sơ công ty (thành lập, niêm yết, vốn điều lệ, nhân sự, website) |

### 4.2. Thị trường — `market_tools.py`
| Tool | Tham số | Mô tả |
|------|---------|-------|
| `get_market_index` | `ticker?` | VN-Index/HNX/UPCOM/VN30; bỏ trống → tất cả |
| `get_gold_price` | — | Vàng miếng SJC, vàng nhẫn, vàng thế giới |
| `get_exchange_rate` | `currency="USD"` | Tỷ giá ngoại tệ/VND |

### 4.3. Phân tích — `analysis_tools.py`
| Tool | Tham số | Mô tả |
|------|---------|-------|
| `get_technical_analysis` | `symbol`, `days=120` | SMA/EMA, RSI(14), MACD, Bollinger, hỗ trợ/kháng cự + tín hiệu |
| `screen_stocks` | `min_pe?`, `max_pe?`, `min_roe?`, `max_pb?`, `min_market_cap?`, `exchange?`, `industry?`, `limit=15` | Sàng lọc theo cơ bản |
| `compare_stocks` | `symbols` (≤5) | So sánh ngang nhiều mã |
| `get_foreign_flow` | `symbol`, `days=20` | Mua/bán ròng khối ngoại theo ngày + tổng |

### 4.4. Tin tức & khuyến nghị — `news_tools.py`
| Tool | Tham số | Mô tả |
|------|---------|-------|
| `get_news` | `topic?`, `limit=5` | Tin tức thị trường mới nhất |
| `get_recommendations` | `symbol?`, `limit=5` | Khuyến nghị đầu tư |

### 4.5. Cá nhân (user-scoped) — `watchlist_tools.py`
> `user_id` được dispatcher **tự inject** từ phiên đăng nhập; LLM không truyền được — chống truy cập dữ liệu người khác. Cần đăng nhập.

| Tool | Tham số | Mô tả |
|------|---------|-------|
| `get_watchlist` | — | Xem danh mục theo dõi |
| `add_to_watchlist` | `symbol` | Thêm mã vào danh mục |
| `remove_from_watchlist` | `symbol` | Xóa mã khỏi danh mục |
| `create_price_alert` | `symbol`, `condition`, `price` | Tạo cảnh báo giá |
| `list_price_alerts` | — | Liệt kê cảnh báo (kèm id) |
| `delete_price_alert` | `alert_id` | Xóa cảnh báo |

---

## 5. Biểu đồ trong chat

Bot có thể chèn biểu đồ giá ngay trong câu trả lời bằng cách phát một khối mã:

````
```chart
{"symbol":"FPT","interval":"3M","title":"Giá FPT 3 tháng"}
```
````

- `interval` hợp lệ: `1D, 1M, 3M, 1Y, 3Y, 5Y, ALL`.
- FE (`MarkdownMessage` → `ChatChart`) tách khối này, gọi API giá `/stocks/{symbol}/prices/chart` và vẽ bằng `LineChart` (lightweight-charts). Phần phân tích bằng chữ vẫn được giữ.

---

## 6. Danh mục theo dõi & Cảnh báo giá

**Models** (`stock_trading/models/`):
- `WatchlistItem` — `user`, `stock` (unique theo cặp user+stock).
- `PriceAlert` — `user`, `stock`, `condition` (ABOVE/BELOW), `target_price`, `is_active`, `is_triggered`, `triggered_at`.

**Cách dùng:**
- Qua **chat**: "theo dõi VNM", "báo tôi khi MWG lên trên 60", "danh mục của tôi", "xóa cảnh báo".
- Qua **giao diện**: trang `/watchlist` (dashboard) — thêm/xóa mã, tạo/xóa cảnh báo, xem trạng thái.

**Đánh giá cảnh báo:** Celery task `check_price_alerts_task` (xem §8) so giá gần nhất với `target_price`; khi thỏa điều kiện → đánh dấu `is_triggered` và **tạo thông báo**.

---

## 7. Thông báo (in-app) & Digest

**Model** `Notification` (`stock_trading/models/notification.py`): `user`, `type` (PRICE_ALERT/SYSTEM), `title`, `message`, `symbol?`, `is_read`.

- **Khi cảnh báo kích hoạt** → tạo `Notification` loại `PRICE_ALERT`.
- **Daily digest** → task `daily_digest_task` (8:00 ngày làm việc) tạo 1 `Notification` loại `SYSTEM` tổng hợp giá các mã trong danh mục theo dõi của mỗi người dùng.
- **FE**: chuông `NotificationDropdown` hiển thị badge số chưa đọc (poll 60s), danh sách, đánh dấu đã đọc / tất cả đã đọc.

---

## 8. Tác vụ nền (Celery Beat)

Khai báo trong `tdk_capital/settings.py` → `CELERY_BEAT_SCHEDULE`:

| Task | Lịch | Chức năng |
|------|------|-----------|
| `check_price_alerts_task` | `*/15` phút, giờ giao dịch (9–11, 13–15, T2–T6) | Đánh giá cảnh báo giá → tạo thông báo |
| `daily_digest_task` | 8:00 (T2–T6) | Tạo digest danh mục theo dõi |

Mã nguồn: `workers/check_price_alerts/task.py`, `workers/daily_digest/task.py`.

---

## 9. Thành phần Frontend

Thư mục `tdk-capital-fe/src/components/chatbot/` và `src/app/(dashboard)/`:

| File | Vai trò |
|------|---------|
| `ChatBotPanel.tsx` | Khung chat chính: stream, lịch sử, auto-scroll, hoãn finalize |
| `ChatInput.tsx` | Ô nhập; Enter gửi & **clear ngay** |
| `StreamingBotMessage.tsx` | Bọc tin bot đang stream + hiệu ứng gõ chữ |
| `BotMessage.tsx` / `MarkdownMessage.tsx` | Render markdown + tách khối `chart` |
| `ChatChart.tsx` | Vẽ biểu đồ giá từ khối `chart` |
| `MemoizedMessage.tsx` | Render tin đã lưu |
| `layout/NotificationDropdown.tsx` | Chuông thông báo (dữ liệu thật) |
| `app/(dashboard)/watchlist/` | Trang quản lý theo dõi + cảnh báo |
| `hooks/useTypewriter.ts` | Hiệu ứng gõ chữ |

**API hooks:** `src/apis/watchlist.ts`, `src/apis/notification.ts`, `src/apis/stock.ts`, `src/apis/hooks/useChatApi.hook.ts`.

---

## 10. Câu hỏi mẫu

- "Giá FPT hôm nay?" → `get_stock_quote`
- "P/E và ROE của HPG?" → `get_financials`
- "Phân tích kỹ thuật MWG" → `get_technical_analysis`
- "Vẽ biểu đồ giá VNM 1 năm" → khối `chart`
- "Tìm cổ phiếu ngân hàng P/E dưới 10, ROE trên 15%" → `screen_stocks`
- "So sánh FPT và HPG" → `compare_stocks`
- "Khối ngoại mua bán ròng SSI 20 phiên" → `get_foreign_flow`
- "Giá vàng SJC hôm nay" / "Tỷ giá USD/VND" → `get_gold_price` / `get_exchange_rate`
- "VN-Index hôm nay" → `get_market_index`
- "Tin tức thị trường mới nhất" → `get_news`
- "Theo dõi VNM" / "Báo tôi khi MWG lên trên 60000" → watchlist/alert tools

---

## 11. Mở rộng: thêm một công cụ mới

1. Viết hàm tool trong `chatbot/agents/tools/<nhóm>.py`: nhận tham số, gọi ORM/service, trả **chuỗi JSON** (dùng `json.dumps(..., default=str)`), xử lý "không có dữ liệu" rõ ràng.
2. Khai báo schema OpenAI (`name`, `description`, `parameters`) và đăng ký vào dict nhóm (vd `STOCK_TOOLS`).
3. Dict nhóm được gộp trong `chatbot/agents/tools/__init__.py` (`_ALL_TOOLS`). Nếu tool cần người dùng, đặt `"needs_user": True` → dispatcher tự inject `user_id`.
4. (Tùy chọn) Bổ sung mô tả năng lực vào `SYSTEM_MESSAGE` trong `assistant.py`.
5. Viết test trong `chatbot/tests/` và chạy `python manage.py test chatbot`.

---

## 12. Kiểm thử

```bash
# Backend (trong tdk-capital-be, qua Docker)
docker compose up -d db redis
docker compose run --rm backend python manage.py test chatbot stock_trading

# Frontend (trong tdk-capital-fe)
npx tsc --noEmit
npm run lint
```

Bộ test bao phủ: các tool (mock service + ORM), phân tích kỹ thuật, screener, watchlist/alert, đánh giá cảnh báo, notification API, daily digest.

---

## 13. Lưu ý vận hành & tuân thủ

- **Mốc thời gian dữ liệu**: giá cổ phiếu cập nhật ~30 phút/lần trong giờ giao dịch (worker) — bot nên nêu rõ thời điểm.
- **An toàn**: không chạy SQL do LLM sinh; mọi tool gọi service/ORM. Tool cá nhân inject `user_id` từ phiên đăng nhập.
- **Tuân thủ**: luôn kèm disclaimer "thông tin tham khảo, không phải lời khuyên đầu tư".
- **Chi phí**: assistant log token usage mỗi lượt; giới hạn ≤4 vòng gọi tool.
