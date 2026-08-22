# DTK Capital — Plan API cho New Design

Branch: BE `feat/market-snapshot` (tdk-capital-be) · FE `feat/new-design` (tdk-capital-fe).
Nguyên tắc (IMPLEMENTATION.md §7): UI chỉ nhận dữ liệu qua **snapshot schema** + `dtkFeed.push(partial)` — nối API không được sửa UI. Dữ liệu trang chuyên biệt (vàng, tin tức, auth) gọi endpoint riêng qua `src/lib/fv/api.ts`.

---

## 1. API mới (Phase A — làm ngay)

| API | Method | Mô tả | Dùng cho |
|---|---|---|---|
| `/api/market/snapshot` | GET (AllowAny) | **Composite snapshot** đúng schema FE: `indices` (Redis `MARKET_INDEX:*` từ SSI stream, fallback `MarketIndexHistory`), `movers` gain/lose/liq + `heatmap` (từ `StockLatestPrice` HOSE, sort ratio_change / total_val, giá quy về nghìn đồng), `world` (Simplize `type=index`, lọc `domestic=false`: Dow/S&P/Nasdaq/Nikkei/Shanghai), `fx` (**hợp đồng 5 vị trí**: USD/VND, Dầu Brent, Vàng, Bitcoin, EUR/VND — thiếu slot nào thì fill giá trị mặc định vì FE đọc `fx[0..4]` theo index), `sentiment` (breadth % mã tăng + avg %). Cache Redis 5s. `flow`/`portfolio` KHÔNG trả — FE giữ local (push partial chỉ merge key có mặt). | FeedProvider poll 5s → `dtkFeed.push()` — mọi trang realtime |

## 2. API giữ nguyên & tích hợp vào FE (Phase A)

| API | Trang | Ghi chú tích hợp |
|---|---|---|
| `POST /api/auth/login` | LoginModal | body `{email, password}` → `{access_token, refresh_token, user}`; lưu token localStorage (`dtk-access`/`dtk-refresh`), `setAuth(email)` giữ nguyên event contract `fv-auth`. sai mật khẩu / mất kết nối → báo lỗi trong modal (KHÔNG còn demo login) |
| `GET /api/news?limit=N` | Tổng quan (Tin tức nổi bật), Tin tức (tab "Tin tức") | response `{data:{items,meta}}`; map `title/excerpt/source/published_date/featured_image/slug`; API lỗi → empty state (KHÔNG còn thẻ tĩnh mock) |

## 3. API Phase B — ĐÃ TÍCH HỢP (per-page, dữ liệu thật)

| API | Trang new-design |
|---|---|
| `GET /api/markets/market/index/history?ticker=&resolution=` | Chỉ số / Tổng quan — range 1W/1M/3M/1Y/5Y thật |
| `GET /api/markets/market/gold` + `market/gold/history` | Giá Vàng — SJC miếng/nhẫn/thế giới + chart thật |
| `GET /api/markets/market/exchange-rate/list` + `history` | Tỷ Giá |
| `GET /api/markets/market/commodity/list` + `history` | Hàng Hóa |
| `GET /api/stocks/<symbol>` + `/prices/chart` + `/price-depth` + `/intraday-trading` + `/financial-ratios` + `/foreign-trading/chart` | Cổ phiếu chi tiết (panel tổng quan, khớp lệnh, lệnh mua bán, NĐTNN, tài chính) |
| `GET /api/stocks/<symbol>/company*`, `/share-holder*`, `/sub-companies`, `/company-officer`, `/cap-and-dividend` | Cổ phiếu — các tab Hồ sơ DN/Số liệu (tab đang placeholder → GIỮ, chưa nối) |
| `GET /api/statistics/foreigner-trading` | Top cổ phiếu — panel Khối ngoại |
| `GET /api/stocks?exchange=&industry=` + `industries/tree` | Bảng giá (nhóm ngành), Bộ lọc |
| `GET /api/stock-trading/valuation-stocks*` | Định giá |
| `GET /api/stock-trading/watchlist*`, `price-alerts*`, `notifications*` | Danh mục theo dõi, chuông thông báo (cần auth) |
| `GET /api/stock-trading/investment-recommendations*` | Tin tức — tab Ý tưởng đầu tư |
| `GET /api/datafeed/chart/history` + `chart/search` + `search` | Siêu biểu đồ (OHLCV thật), ô tìm mã Header |
| `POST /api/chat/` (SSE) | ChatWidget (DTK Agent) |
| accounts còn lại (`sign-up`, `verify-email`, `google/callback`, `account/me`, `token/refresh`) | LoginModal mở rộng + Cài đặt |

## 4. API/thành phần XÓA (không còn dùng ở new design)

| Xóa | Lý do | Phạm vi xóa |
|---|---|---|
| `GET /blogs/posts`, `/blogs/posts/<slug>` | New design không còn trang Blog | views/serializers/filters/urls (GIỮ model + admin — không mất dữ liệu) |
| `GET /blogs/categories`, `/blogs/tags` | Đi cùng blog | như trên |
| `blogs/posts/<id>/comments*` (list/create/update/destroy) | Không còn UI comment | như trên |
| `POST /api/contacts` | New design không có form liên hệ | views/serializers/urls (GIỮ model + admin) |

> Không xóa app/model/migration nào — chỉ gỡ lớp API (views/serializers/filters/urls) để dữ liệu và trang admin còn nguyên. `blogs.models.New` vẫn dùng (chatbot news_tools + `/api/news`).

## 5. Frontend integration (Phase A)

- `.env`: thêm `NEXT_PUBLIC_API_URL` (mặc định `http://localhost:8000`).
- `src/lib/fv/api.ts`: `fetchSnapshot()` (unwrap `{data}`, validate + map về `Partial<MarketSnapshot>`, kèm derive `flow` từ breadth heatmap), `fetchNews(limit)`, `apiLogin(email, pass)`; tất cả trả `null` khi lỗi (timeout 8s, AbortController).
- `FeedProvider`: poll 5s → `dtkFeed.push(partial)`; **simulator đã XÓA hẳn** — API lỗi thì giữ dữ liệu cuối (live=false), retry 10s. `window.dtkFeed` giữ nguyên hợp đồng.
- `LoginModal`: submit → `apiLogin`; 401/network → hiện lỗi (demo login đã xóa).
- Home news + Tin tức tab "Tin tức": `fetchNews()` → map thẻ; lỗi → empty state.

## 6. Unit tests (sau khi implement)

**Backend** (`markets/tests/test_market_snapshot.py`, chạy `python manage.py test markets`):
- [x] fx đủ 5 slot đúng thứ tự kể cả khi Simplize chết (fallback defaults)
- [x] indices từ Redis (mock RedisService) + fallback MarketIndexHistory
- [x] movers/heatmap từ StockLatestPrice (fixture ORM), giá quy nghìn đồng, sort đúng
- [x] sentiment trong [0,100]
- [x] endpoint `/api/market/snapshot` trả 200 + envelope success_response
- [x] blogs/contacts: URL đã gỡ trả 404, `/api/news` vẫn 200

**Frontend** (vitest, `npm test`):
- [x] `format.ts`: fmt/sign/gen deterministic/chash/nowStr
- [x] `api.ts` mapSnapshot: unwrap envelope, bỏ key lạ, giữ hợp đồng fx 5 phần tử, series accumulate
- [x] `data-feed.ts`: push(partial) merge đúng + emit; xác nhận không còn simulator
- [x] `derive.ts`: idxCards flash bg, moverData sort, fxRows positional

## 7. Trình tự thực hiện
1. ✅ Plan này
2. BE: MarketSnapshotService + view + url (+ cache)
3. BE: gỡ blogs posts/categories/tags/comments + contacts API
4. FE: api.ts + FeedProvider live mode + LoginModal + news
5. Unit tests BE + FE, build + lint cả hai
6. Commit + push 2 branch, cập nhật CLAUDE.md 2 repo

## 8. Trạng thái
- ✅ Phase A hoàn tất, mock đã xóa (simulator, demo login, thẻ tin tĩnh). E2E Playwright xác nhận UI render dữ liệu thật từ /api/market/snapshot (USD/VND, Dow Jones live). BE 16 tests + FE 26 tests pass.

## 9. Phase B — hoàn tất (bỏ hết dữ liệu suy diễn hash)
- MỚI `GET /api/market/board` (bảng giá theo ngành ICB2), `GET /api/market/top?exchange=` (top thanh khoản + khối ngoại; tự doanh chưa có nguồn → FE hiện "Chưa có dữ liệu"), `GET /api/stocks/<symbol>/overview` (composite: quote, công ty, ratios, nến 90 phiên, NĐTNN, depth/matched best-effort qua vnstock).
- Snapshot heatmap mở rộng {code, pct, price, ref, vol} → Danh mục/Bộ lọc dùng quote thật.
- FIX bug backend có sẵn: /api/market/gold 500 khi DB trống (fallback Simplize GOLD:VN); datafeed type=index & type=gold chưa từng được implement (_get_index_history/_get_gold_history) — đã viết + trả float.
- FE: bang-gia/top-co-phieu/co-phieu/sieu-bieu-do/dinh-gia/gia-vang/ty-gia/tin-tuc(Ý tưởng)/chi-so ranges đều gọi API thật; EMA + tín hiệu B/S tính từ nến thật (candlesToSuper); mọi block thiếu nguồn hiện "—"/"Chưa có dữ liệu" thay vì số suy diễn.
- Dữ liệu local = PIPELINE THẬT (đã xóa seed_dev_data theo yêu cầu): `docker compose up -d` (Postgres + Redis + worker SSI stream realtime) rồi chạy trong container: `init_stocks_data`, `init_market_index_data` + `crawl_market_index_data`, `init_gold_data` + `crawl_gold_data`, `crawl_company_info`/`crawl_stock_price_history`/`crawl_finance_indicator` (per --symbol hoặc full). Backend tự fallback quote EOD thật từ StockPriceHistory khi worker realtime chưa ghi StockLatestPrice; fix map ticker thật (HNXIndex/HNXUpcomIndex) và sàn HSX≡HOSE.
- Tests: BE 24 (markets+stocks+blogs) + FE 36 (vitest) pass; E2E Playwright 22/22 PASS trên 11 trang với dữ liệu thật.
- Còn lại (chưa có nguồn dữ liệu/API): GD tự doanh, watchlist cá nhân (panel "Danh mục của tôi"), tab BCTC/Lịch sự kiện/Báo cáo (nội dung biên tập), flow intraday (đang derive từ breadth heatmap).
