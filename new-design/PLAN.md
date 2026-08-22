# DTK Capital — Plan Implement New Design (tdk-capital-fe)

Branch: `feat/new-design` · Stack: Next.js 16 (App Router) + Tailwind CSS 4 + ECharts 5 + TypeScript.
Nguồn design: các file `.dc.html` trong `new-design/` + `IMPLEMENTATION.md`.

Quy tắc chung (áp cho MỌI mục):
- Chỉ dùng CSS variables cho màu (`--bg --panel --panel2 --navbg --border --border2 --hair --text --muted --faint --active --activeb --hover --link --dim --green --red --upg`); tăng/giảm chỉ qua `--green`/`--red`.
- Font duy nhất: Be Vietnam Pro (400–800), áp cả vào ECharts.
- Chart nhận palette `FV.pal()` theo theme, re-setOption khi đổi theme, resize theo window, dispose khi unmount.
- Tailwind arbitrary values giữ đúng số liệu design (padding, radius, font-size…).
- Trang bọc trong shell chung: Sidebar + Header + main + Footer + ChatWidget + LoginModal, `min-width:1440px`.

---

## Phase 0 — Dọn dẹp template cũ
- [x] Checkout branch `feat/new-design`
- [x] Xóa pages cũ: `src/app/(auth)`, `(dashboard)`, `(static-page)`, `next-apis`, `error.tsx`, `not-found.tsx`, `page.module.css`
- [x] Xóa `src/apis`, `src/components/*` (cũ), `src/contexts`, `src/hooks`, `src/store`, `src/prototype`, `src/icons`, `src/schemaValidations`, `src/constants`, `src/utils`, `src/types`, `src/lib/{i18n,sysLog}.ts`
- [x] Xóa assets cũ trong `public/`: `finbiz-template/`, `trading-view/`, `locales/`, `images/`, `avatar/`, `image.png`, `logo.jpg`
- [x] Copy `dtk-logo.png` từ new-design vào `public/`
- [x] `package.json`: bỏ deps không dùng (highcharts, apexcharts, tradingview-widgets, lightweight-charts, i18next*, react-hook-form, zod, swiper, flatpickr, foamtree, react-select…, axios, react-query, zustand…); thêm `echarts`; bỏ script `build-chart`
- [x] `postcss.config.js`: bỏ `postcss-prefix-selector` (finbiz); `next.config.ts`: giữ standalone, bỏ svgr/remotePatterns không cần

## Phase 1 — Nền tảng (tokens, theme, font)
- [x] `src/app/globals.css`: `@import "tailwindcss"` + tokens dark trên `body` + light trên `body.light` + resets (`a`, `::placeholder`, box-sizing, `body.light .dtk-logo{filter:none}`) + `@keyframes dtkpulse`
- [x] `src/app/layout.tsx`: font Be Vietnam Pro (next/font, weights 400–800), metadata DTK Capital, script chống FOUC đọc `localStorage['dtk-theme']` set class `light` trước hydration
- [x] Theme util: `dtk-theme` trong localStorage, event `fv-theme`, hook `useTheme()`
- [x] Auth util: `dtk-auth` localStorage, events `fv-auth` / `fv-open-login`, hook `useAuth()`

## Phase 2 — Lớp dữ liệu (port fv-lib + data-feed)
- [x] `src/lib/fv/types.ts` — Snapshot schema (indices, movers, world, fx, heatmap, flow, sentiment, portfolio)
- [x] `src/lib/fv/format.ts` — `fmt, sign, gen, chash, nowStr`
- [x] `src/lib/fv/data.ts` — `names, fullNames, iconMap, mkRow, mk2, baseSnap, cardSets, toolDefs, sideDef, headerMenus, routes (label→Next route)`
- [x] `src/lib/fv/data-feed.ts` — class `DataFeed` (simulate 2s, `push(partial)`, `connect(ws)`, expose `window.dtkFeed`)
- [x] `src/lib/fv/derive.ts` — `idxCards, senVals, moverData, stockRows, fxRows, boardCols, topPanels(defs+exCodes), superData, stockVals(h4-hash), dgiaVals, goldVals+goldChart, mainSeries` (pure functions, state truyền vào)
- [x] `src/lib/fv/charts.ts` — `pal, tip, catAxis, optMain(line/bar/candle+volume), optFlow, optGauge, optImpact, heatColor, optHeat, optSuper(EMA+B/S marks), optGold`
- [x] `src/lib/fv/bubbles.ts` — canvas physics bong bóng dòng tiền (va chạm, gradient, nhãn %)
- [x] `src/components/FeedProvider.tsx` — context snapshot + flash up/down (reset 800ms)
- [x] `src/components/EChart.tsx` — wrapper init/setOption/resize/dispose, re-render theo theme + snapshot

## Phase 3 — Components dùng chung
- [x] `Sidebar` — 2 trạng thái 212px/64px (localStorage `dtk-sidebar`, event `fv-toggle-sidebar`); logo DTK (`brightness(1.5)` dark); nav Tổng quan + 3 nhóm A/B/C từ `sideDef` (hairline ngăn cách); item active `--active/--activeb`; card "Nâng cấp trải nghiệm" (icon kim cương, nút xanh `#1f9d63`); thu gọn: icon 42×42 + tooltip + nút tròn nâng cấp
- [x] `Header` — nút toggle sidebar (icon đổi theo trạng thái); ô tìm mã CK (Enter + regex `[A-Z0-9]{3}` → `/co-phieu?ma=`); nav ngang: Thị trường (active, underline `#4c6ef5`) / Cổ phiếu / Tin tức / Phân tích / Công cụ / Diễn đàn — 4 dropdown hover (delay đóng 180ms, panel 230–250px, shadow, icon `#4c6ef5`); badge LIVE (dot pulse); badge Pro (`#0e3b2e/#34d792/#1d5c47`); chuông; toggle theme (moon/sun); Đăng nhập `#4c6ef5` ↔ avatar gradient chữ cái đầu (click = logout)
- [x] `Footer` — grid logo + tagline "Intelligent Investing" (vàng `#f2a33c`, underline) + 6 cột link (Sản phẩm/Công ty/Hỗ trợ/DTK Learning/Chính sách/Mạng xã hội); "Về chúng tôi" điều hướng thật
- [x] `ChatWidget` — nút tròn floating gradient `#4c6ef5→#22d3ee`; panel 362px: header DTK Agent, 6 quick action (icon + câu trả lời canned), bubble user phải xanh / bot trái panel2, input pill + nút gửi, disclaimer
- [x] `LoginModal` — overlay blur, card 380px; form email/password (Enter submit); nút Đăng nhập; divider "hoặc"; nút Google (logo 4 màu, email demo); mở qua event `fv-open-login`; demo auth localStorage
- [x] `IndexCards` — 4 thẻ chỉ số: code, giá, delta ±%, sparkline SVG polyline 110×36 (16 điểm cuối), flash nền xanh/đỏ khi giá đổi (`color-mix` 10%)
- [x] `MoversTable` — 3 tab pill (Tăng mạnh/Giảm mạnh/Thanh khoản cao); bảng 4 cột; mã CK click → trang cổ phiếu; "Xem tất cả"
- [x] `PageHeader` — nút "← Tổng quan" + title 22px extrabold + LIVE dot + đồng hồ realtime `dd/MM/yyyy HH:mm:ss`

## Phase 4 — Pages (16 routes)
| # | Route | Design | Nội dung phải có |
|---|---|---|---|
| 1 | `/` | Tong Quan | Hero 255px (gradient overlay, 2 nút CTA, nowStr); IndexCards; grid 1.32fr/1fr: chart chính (3 loại line/bar/candle + volume, tab 3 chỉ số, range 1D–5Y, giá lớn + delta) + MoversTable; panel Bảng điện: Dòng tiền (optFlow + chú giải), Tâm lý (gauge + số + nhãn Bi quan/Trung lập/Lạc quan), Tác động Index (optImpact); Bản đồ nhiệt: toggle Bong bóng/Lưới (canvas bubbles ↔ treemap); Tin tức nổi bật 4 thẻ + dots; **cột phải 330px**: Chỉ số thế giới (5), Tỷ giá & Hàng hóa (5), Danh mục của tôi (donut conic 70.5/20.3/9.2 + tổng + %) |
| 2 | `/chi-so` | Chi So | PageHeader; IndexCards; panel chart: tab 3 chỉ số + range 6 nút + giá lớn + optMain(line, no vol, 280px) |
| 3 | `/bang-gia` | Bang Gia | Grid auto-fit 250px: 7 cột ngành (icon + tên + % TB ▲▼) , mỗi cột 8 mã: nền + màu theo thang trần/sàn (tím/xanh/teal/vàng/đỏ… theo theme), sort theo % |
| 4 | `/co-phieu?ma=` | Co Phieu | Panel tổng quan: avatar mã, tên đầy đủ, mô tả, giá 30px + chip %, thấp/cao nhất, 9 chỉ số (Vốn hóa, P/E, EPS, KLGD, P/B, BV, SLCP, EV/EBITDA, Rủi ro); thanh 8 tab; grid 1fr/320px: Biểu đồ giá (OHLC row + nút Siêu biểu đồ + optSuper 410px) + Thông tin giao dịch (3 lệnh mua/bán + GD NĐTNN); phải: Đánh giá 360 (donut conic + điểm/100 + nhãn), Chi tiết khớp lệnh (14 dòng time/KL/giá/%/M-B), Tài chính (%7D/1M/YTD/1Y + KLGD TB + Beta) |
| 5 | `/danh-muc` | Danh Muc | Bảng 6 cột (Mã/Công ty/Giá/Thay đổi/%/KL) từ `stockRows` (18 mã heatmap) |
| 6 | `/top-co-phieu` | Top Co Phieu | 3 panel: TOP 10 CP (header gradient xanh dương), Khối ngoại (tím), Tự doanh (cam); mỗi panel: tab HOSE/HNX/UPCOM riêng + nút Bộ lọc + bảng cột theo `grid` def + nút "Xem thêm" viền màu accent |
| 7 | `/sieu-bieu-do` | Sieu Bieu Do | Chưa đăng nhập: gate (SVG blur nền, khóa, nút Đăng nhập); đã đăng nhập: tab 5 mã + chú giải EMA10/EMA20, OHLC row, optSuper 410px + card nổi "TÍN HIỆU THEO DÒNG TIỀN" (mã, giá, trạng thái, lợi nhuận, giá vốn, EMA20/Sell, 3 mốc chốt lãi, khuyến nghị) |
| 8 | `/dinh-gia` | Dinh Gia | 7 tab underline; bảng 12 cột (min-width 1100, scroll-x): mã (blur khi chưa login → click mở LoginModal), giá, tăng lên ±%, giá trị hợp lý, 4 xếp hạng chữ màu, khuyến nghị, P/E, EV/EBITDA, vốn hóa |
| 9 | `/gia-vang` | Gia Vang | Title ngày; box tóm tắt (active bg, 3 đoạn + link); 3 card SJC/nhẫn/thế giới (mua đỏ/bán xanh border-left, USD/oz + quy đổi + chênh lệch); grid 1fr/330px: 6 stat card + chart optGold 390px (6 range tab + unit VND/% + chú giải 4 màu) | phải: Tỷ suất đầu tư (5 tab + bar chart CSS 4 kênh), Góc nhìn chuyên gia (4 tin ▸ vàng) |
| 10 | `/ty-gia` (+`?loai=Hàng Hóa`) | Ty Gia | List 4 dòng icon tròn + tên + giá + delta; title đổi theo query; footnote |
| 11 | `/tinh-lai-suat` | Tinh Lai Suat | Grid 2 cột: form 3 input (số tiền/lãi suất/kỳ hạn) + card kết quả nền `--upg` (FV lãi kép xanh 28px, tiền lãi, công thức); format triệu/tỷ đồng |
| 12 | `/bo-loc` | Bo Loc | 4 chip filter dropdown + nút "Lọc cổ phiếu" xanh; bảng như Danh mục |
| 13 | `/cong-cu` | Cong Cu | 3 card công cụ (icon, tên, mô tả, "Mở công cụ →", hover viền xanh) từ `toolDefs` |
| 14 | `/tin-tuc` (+`?tab=`) | Tin Tuc | 5 tab pill (Ý tưởng/BCTC/Tin tức/Lịch sự kiện/Báo cáo) từ `cardSets`; grid 2 cột thẻ (tag pill + date + title + sum + "Đọc chi tiết →"); title = tab |
| 15 | `/cai-dat` | Cai Dat | Panel max-w 680: switch Giao diện tối (toggle thật, animation), badge "Đang bật" realtime, dropdown Ngôn ngữ, switch Thông báo |
| 16 | `/ve-chung-toi` | Ve Chung Toi | Card giới thiệu (Intelligent Investing vàng); ĐỘI NGŨ: 4 card thành viên (placeholder ảnh 210px + tên + role) |
| 17 | `/bai-viet` | Bai Viet (spec BAI-VIET-FULL) | ✅ 3 chế độ: `?set=&i=` bài biên tập (articles.ts — 20 bài từ gói design, layout spec §3: breadcrumb + grid 1fr/330px, pill+date, h1 27px, byline avatar gradient, hero 340px, sapo, paras, hộp "Điểm chính", disclaimer; aside Tin liên quan 3 thẻ + CTA bản tin); `?slug=` tin THẬT `GET /api/news/<slug>` (backend crawl HTML bài gốc → render `.article-html`, link "Đọc bài gốc"); `?rec=` khuyến nghị `GET /api/investment-recommendations/<id>` (facts thật + rich text; ẩn → nhắc đăng nhập). Link vào: thẻ Tin tức nổi bật (trang chủ) + tab Tin tức → `?slug=`; tab Ý tưởng → `?rec=`; 3 tab còn lại → `?set=&i=`. Sitemap +20 URL biên tập. |

Sidebar `active` từng trang: 1=Tổng quan, 2=Chỉ số, 3=Bảng giá thông minh, 4=Cổ phiếu, 5=Danh mục theo dõi, 6=Top cổ phiếu, 7=Siêu biểu đồ, 8=Định giá cổ phiếu, 9=Giá Vàng, 10=Tỷ Giá, 11=Công cụ, 12=Bộ lọc cổ phiếu, 13=Công cụ, 14=Tin tức, 15=Cài đặt, 16=Về chúng tôi.

## Phase 4 — trạng thái: ✅ đủ 16 trang (build + lint + smoke test 200 OK)

## Phase 5 — QA / hoàn tất
- [x] `npm run build` pass, `npm run lint` pass
- [x] Đổi theme trên mọi trang: chart đổi màu, logo hết filter, không màu hardcode sai
- [x] Flash xanh/đỏ khi tick 2s; resize chart; unmount không leak (dispose)
- [x] Search Enter → `/co-phieu?ma=XXX`; blur Định giá + gate Siêu biểu đồ theo auth
- [x] Commit + push branch `feat/new-design`
