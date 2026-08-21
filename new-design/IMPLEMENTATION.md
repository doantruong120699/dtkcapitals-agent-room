# DTK Capital — Tài liệu Implementation

Tài liệu hướng dẫn triển khai toàn bộ design dashboard tài chính DTK Capital thành sản phẩm thật. Nguồn tham chiếu: các file `.dc.html` trong project này.

---

## 1. Tổng quan sản phẩm

Dashboard theo dõi thị trường chứng khoán Việt Nam, ngôn ngữ tiếng Việt, gồm 15 màn hình dùng chung một khung layout (Sidebar + Header + Main + Footer), theme sáng/tối, dữ liệu realtime, biểu đồ ECharts.

**Stack tham chiếu của bản design:**
- Font: **Be Vietnam Pro** (Google Fonts, weight 400–800)
- CSS: Tailwind (arbitrary values) + CSS variables cho theming (`dtk-capital.css`)
- Chart: **ECharts 5.5.1**
- Data: lớp `DataFeed` (mô phỏng random-walk, có sẵn điểm nối WebSocket/REST)
- Logic dùng chung: `fv-lib.js` (`window.FV`)

Khi implement thật, có thể map sang React/Next.js + Tailwind + ECharts; mọi cấu trúc dưới đây giữ nguyên.

---

## 2. Cấu trúc file trong design

| File | Vai trò |
|---|---|
| `Tong Quan.dc.html` | Trang chủ / Tổng quan thị trường |
| `Chi So.dc.html` | Chỉ số (VN-INDEX, HNX, UPCOM, VN30) |
| `Bang Gia.dc.html` | Bảng giá thông minh |
| `Co Phieu.dc.html` | Chi tiết cổ phiếu (`?ma=FPT`) |
| `Danh Muc.dc.html` | Danh mục theo dõi / khuyến nghị |
| `Top Co Phieu.dc.html` | Top cổ phiếu |
| `Sieu Bieu Do.dc.html` | Siêu biểu đồ (candle + EMA + tín hiệu B/S) |
| `Dinh Gia.dc.html` | Định giá cổ phiếu |
| `Gia Vang.dc.html` | Giá vàng |
| `Ty Gia.dc.html` | Tỷ giá / Hàng hóa (`?loai=Hàng Hóa`) |
| `Tinh Lai Suat.dc.html` | Công cụ tính lãi suất |
| `Bo Loc.dc.html` | Bộ lọc cổ phiếu |
| `Cong Cu.dc.html` | Danh mục công cụ |
| `Tin Tuc.dc.html` | Tin tức (tab qua `?tab=...`) |
| `Cai Dat.dc.html`, `Ve Chung Toi.dc.html` | Cài đặt, Về chúng tôi |
| **Component chung** | `Sidebar`, `Header`, `Footer`, `ChatWidget`, `LoginModal`, `IndexCards`, `MoversTable` |
| **Hạ tầng** | `fv-lib.js`, `data-feed.js`, `dtk-capital.css`, `dtk-logo.png` |

---

## 3. Design tokens (CSS variables)

Theme gắn trên `body` (mặc định dark; thêm class `light` cho sáng). Toàn bộ UI chỉ dùng biến — không hardcode màu nền/chữ.

### Dark (mặc định)
```css
--bg:#0a101f;      --panel:#101a30;   --panel2:#0c1426;  --navbg:#0c1326;
--border:#1b2946;  --border2:#17213b; --hair:#121b32;
--text:#e9eefa;    --muted:#8b99ba;   --faint:#5a6a8f;
--active:#1c2a52;  --activeb:#2a3c6e; --hover:#141e38;
--link:#7ea2ff;    --dim:#243254;
--green:#3ddc97;   --red:#ff6b6b;
--upg:linear-gradient(160deg,#141e3d,#101731);
```

### Light (`body.light`)
```css
--bg:#eef1f7;      --panel:#ffffff;   --panel2:#f4f6fb;  --navbg:#ffffff;
--border:#dfe6f0;  --border2:#e7ecf4; --hair:#edf0f6;
--text:#1a2440;    --muted:#5f6c8a;   --faint:#8a94ad;
--active:#e3e9fb;  --activeb:#c3cff2; --hover:#f0f3fa;
--link:#3f5edb;    --dim:#cdd6e6;
--green:#0d9e5e;   --red:#d93a3a;
--upg:linear-gradient(160deg,#edf1fc,#e2eafc);
```

### Màu cố định (không theo theme)
- Accent xanh chính: `#4c6ef5` (nav active underline, icon dropdown, nút Đăng nhập; hover `#5d7dff`)
- Logo/brand vàng: `linear-gradient(135deg,#f2a33c,#c47a12)`
- Nút nâng cấp xanh lá: `#1f9d63` (hover `#25b673`); badge Pro: nền `#0e3b2e`, chữ `#34d792`, viền `#1d5c47`
- LIVE dot: `#3ddc97` + animation `dtkpulse` (pulse box-shadow 1.6s)
- Heatmap: thang màu riêng trong `FV.heatColor` (trần tím `#8b2fd6`, sàn xanh dương `#0e7fc9`, tăng `#0da95f→#235c40`, giảm `#5c2b35→#e23c3c`, tham chiếu `#3d4a6b`)
- Avatar user: `linear-gradient(135deg,#4c6ef5,#22d3ee)`

### Resets bắt buộc
```css
html,body{margin:0;padding:0;background:var(--bg)}
*{box-sizing:border-box}
a{color:var(--link);text-decoration:none}  a:hover{color:#aac2ff}
::placeholder{color:var(--faint)}
body.light .dtk-logo{filter:none}  /* logo dark cần brightness(1.5) */
```

---

## 4. Typography & spacing

- Font duy nhất: `'Be Vietnam Pro', sans-serif` — áp cả vào ECharts (`textStyle.fontFamily`).
- Cỡ chữ chuẩn: body 13–14.5px; label phụ 11–12.5px; tiêu đề panel ~15–16px bold; số lớn (chỉ số, tổng tài sản) 22–28px extrabold.
- Bo góc: panel `14px`, control/nút `9–10px`, dropdown `12px`, pill `999px`.
- Khoảng cách: gap giữa panel `20px`, padding main `20px 24px`, padding panel `20px`.
- Viền: panel `1px solid var(--border)`; ngăn cách nhẹ `var(--border2)` / `var(--hair)`.
- Shadow dropdown: `0 18px 44px rgba(5,10,25,0.4)`.

---

## 5. Khung layout chung (mọi trang)

```
<body min-width 1440px, flex>
├─ Sidebar (sticky, h-100vh, scroll riêng)
│    • Mở: 212px — logo DTK + nav 3 nhóm + card "Nâng cấp trải nghiệm"
│    • Thu gọn: 64px — icon 42×42, tooltip title
│    • Trạng thái mở/đóng lưu localStorage, toggle từ Header
├─ Cột phải (flex-1, min-w-0)
│    ├─ Header (sticky top-0 z-20, border-bottom)
│    │    nút toggle sidebar · ô tìm mã CK (Enter → Co Phieu?ma=) ·
│    │    nav ngang có dropdown hover (Thị trường / Cổ phiếu / Tin tức /
│    │    Phân tích / Công cụ / Diễn đàn) · badge LIVE · badge Pro ·
│    │    chuông · toggle theme · avatar / nút Đăng nhập
│    ├─ <main> nội dung trang (padding 20px 24px, gap 20px)
│    └─ Footer (~320px)
├─ ChatWidget (floating)
└─ LoginModal (overlay)
```

- Nav sidebar chia 3 nhóm (phân cách hairline): **A** Thị trường (Chỉ số, Bảng giá, Danh mục, Top CP, Siêu biểu đồ, Định giá…), **B** Hàng hóa/Công cụ (Giá vàng, Tỷ giá, Tính lãi suất, Bộ lọc, Công cụ, Tin tức), **C** Hệ thống (Cài đặt, Về chúng tôi).
- Item active: nền `var(--active)`, viền `var(--activeb)`, chữ `var(--text)`, đậm; hover: `var(--hover)`.
- Trang Tổng quan có thêm cột phải `330px` (grid `minmax(0,1fr) 330px`): thế giới/FX, sentiment gauge, dòng tiền, portfolio.

---

## 6. Routing

Điều hướng bằng label → URL (giữ nguyên khi chuyển SPA, map sang route):

```js
FV.routes = { 'Tổng quan':'Tong Quan', 'Chỉ số':'Chi So', 'Bảng giá thông minh':'Bang Gia',
  'Danh mục theo dõi':'Danh Muc', 'Top cổ phiếu':'Top Co Phieu', 'Siêu biểu đồ':'Sieu Bieu Do',
  'Định giá cổ phiếu':'Dinh Gia', 'Giá Vàng':'Gia Vang', 'Tỷ Giá':'Ty Gia',
  'Hàng Hóa':'Ty Gia?loai=Hàng Hóa', 'Tính lãi suất':'Tinh Lai Suat', 'Bộ lọc cổ phiếu':'Bo Loc',
  'Công cụ':'Cong Cu', 'Tin tức':'Tin Tuc' (+ ?tab=...), 'Cài đặt':'Cai Dat', 'Về chúng tôi':'Ve Chung Toi' };
// Chi tiết cổ phiếu: 'Co Phieu?ma=<CODE>'
```

---

## 7. Lớp dữ liệu (quan trọng nhất khi nối backend)

### 7.1 Snapshot schema — hợp đồng dữ liệu duy nhất của toàn app
```ts
{
  time: number,                       // epoch ms
  indices: [{ code, value, prevClose, series: number[] }],   // VN-INDEX, HNX, UPCOM, VN30
  movers: { gain|lose|liq: [{ code, price, ref }] },          // top tăng/giảm/thanh khoản
  world:  [{ ic, name, value, change, dp }],                  // Dow, S&P, Nasdaq, Nikkei, Shanghai
  fx:     [{ ic, name, value, change, dp }],                  // USD/VND, Brent, Vàng, BTC, EUR
  heatmap:[{ code, pct }],                                    // % thay đổi từng mã
  flow:   number[],                                           // dòng tiền intraday (-0.55..0.95)
  sentiment: number,                                          // 0..100
  portfolio: { total, pct }
}
```

### 7.2 DataFeed (`data-feed.js`)
- Mặc định: mô phỏng tick 2s (random-walk quanh `FV.baseSnap()`).
- **Nối dữ liệu thật — chọn 1 trong 2, không phải sửa UI:**
  1. `dtkFeed.connect('wss://endpoint/stream')` — mỗi message là JSON partial-snapshot
  2. `dtkFeed.push({ indices:[...], heatmap:[...] })` — tự gọi từ REST polling / SSE
- `push(partial)` merge vào snapshot rồi emit cho mọi listener; UI tự re-render + flash up/down (giá tăng nháy xanh, giảm nháy đỏ, reset sau 800ms).

### 7.3 Vòng đời trang (`FV.boot / FV.unboot`)
Mỗi trang gọi trong mount/unmount: áp theme, subscribe feed, listener `fv-theme` / `fv-auth` / `resize` (resize mọi chart), cleanup toàn bộ + dispose chart khi unmount.

---

## 8. Charts (ECharts) — option builders trong `fv-lib.js`

Tất cả chart lấy palette theo theme qua `FV.pal()`; re-setOption khi đổi theme. Đồng bộ sau render bằng debounce ~60ms (`FV.sched`), init/tái-init an toàn qua `FV.ecFor(comp, elId, mkOption)`.

| Builder | Dùng cho | Ghi chú |
|---|---|---|
| `optMain(cd,P,withVol)` | Chart chỉ số/cổ phiếu chính | 3 kiểu: line (area gradient), bar, candle (gộp bucket ~40 nến); kèm panel volume khi `withVol` |
| `optFlow(flow,P)` | Dòng tiền intraday | 2 line area xanh/đỏ tách phần dương/âm |
| `optGauge(v,P)` | Sentiment | Gauge nửa vòng, 5 dải màu đỏ→xanh |
| `optImpact(hsort,P)` | Tác động lên index | Bar 7 mã kéo lên + 5 mã kéo xuống |
| `optHeat(heat,P)` | Heatmap treemap | Màu theo `FV.heatColor`, span lớn cho VCB/VHM/FPT |
| `optSuper(sr,P)` | Siêu biểu đồ | Candle + EMA nhanh/chậm + markPoint tín hiệu B/S + volume |
| `optGold(g,P)` | Giá vàng | Multi-line 4 màu |

Trục thời gian intraday: nhãn `09:00, 10:00, 11:00, 13:00, 14:00, 15:00` (nghỉ trưa HOSE).

---

## 9. Theme, auth, persistence (localStorage)

| Key | Giá trị | Ý nghĩa |
|---|---|---|
| `dtk-theme` | `'light'` / khác | Theme; toggle phát event `fv-theme` |
| `dtk-auth` | email | Đăng nhập giả lập; event `fv-auth`; `fv-open-login` mở LoginModal |
| (sidebar) | mở/đóng | Trạng thái sidebar |

- Chưa đăng nhập: nút **Đăng nhập** (`#4c6ef5`). Đã đăng nhập: avatar gradient chữ cái đầu email; click = đăng xuất.
- Khi làm backend thật: thay `dtk-auth` bằng session/JWT, giữ nguyên event contract.

---

## 10. Format & tiện ích

- Số: `toLocaleString('en-US')` với số thập phân theo loại (`FV.fmt`); delta luôn có dấu `+/-` kèm `(±x.xx%)` (`FV.sign`).
- Thời gian: `dd/MM/yyyy HH:mm:ss` (`FV.nowStr`).
- Tăng = `var(--green)`, giảm = `var(--red)` — nhất quán toàn app.
- Tên mã: `FV.names` (ngắn) / `FV.fullNames` (đầy đủ) — thay bằng API danh mục khi có backend.

---

## 11. Checklist triển khai

**Giai đoạn 1 — nền tảng**
- [ ] Setup project (React/Next + Tailwind), import Be Vietnam Pro, port `dtk-capital.css` (tokens + resets + keyframes `dtkpulse`)
- [ ] ThemeProvider (dark/light qua class trên body, persist localStorage)
- [ ] Layout shell: Sidebar (2 trạng thái + persist) · Header (search, 4 dropdown hover, LIVE, theme toggle, auth) · Footer · LoginModal · ChatWidget

**Giai đoạn 2 — dữ liệu**
- [ ] Port `DataFeed` + snapshot schema; context/store phát snapshot mỗi tick
- [ ] Flash up/down khi giá đổi; port bộ option builders ECharts + palette 2 theme

**Giai đoạn 3 — các trang** (theo thứ tự ưu tiên)
- [ ] Tổng quan (đủ: IndexCards, chart chính 3 kiểu, MoversTable, heatmap, cột phải)
- [ ] Chỉ số · Bảng giá · Cổ phiếu chi tiết · Top cổ phiếu · Siêu biểu đồ
- [ ] Định giá · Giá vàng · Tỷ giá/Hàng hóa · Tin tức
- [ ] Tính lãi suất · Bộ lọc · Công cụ · Cài đặt · Về chúng tôi

**Giai đoạn 4 — nối thật**
- [ ] Thay simulator bằng WebSocket/REST qua `connect()`/`push()` — không sửa UI
- [ ] Auth thật; danh mục mã CK từ API
- [ ] QA: đổi theme mọi trang (chart phải đổi màu), min-width 1440px, resize chart, cleanup khi rời trang

---

## 12. Quy ước cần giữ khi mở rộng

1. Màu chỉ qua CSS variables; xanh/đỏ chỉ qua `--green`/`--red`.
2. Mọi trang mới: bọc trong shell chung, khai báo `active` cho Sidebar.
3. Chart mới: viết option builder nhận palette `P`, không hardcode màu chữ/lưới.
4. Dữ liệu mới: mở rộng snapshot schema + `push()` partial, không tạo kênh dữ liệu riêng.
5. Copy tiếng Việt, có dấu, ngắn gọn; đơn vị: điểm (index), nghìn đồng (giá CP), tỷ (thanh khoản).
