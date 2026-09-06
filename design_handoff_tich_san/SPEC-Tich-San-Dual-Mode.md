# Spec: Tích sản cổ phiếu — 2 chế độ (Kỳ vọng / Lịch sử)

Tài liệu implement cho công cụ "Tích sản cổ phiếu" trong `Tinh Lai Suat.dc.html` (+ helper `fv-lib.js`). Chỉ mô tả logic & cấu trúc — không chứa code/CSS.

## 1. Tổng quan

Một trang, hai chế độ, phân nhánh theo URL:

- **Chế độ KỲ VỌNG** — `?tool=dca` (không có `ma`)
  Người dùng tự nhập giả định tương lai. Trang chính, kèm bảng xếp hạng lịch sử các mã để khám phá.
- **Chế độ LỊCH SỬ** — `?tool=dca&ma=FPT`
  Trang chi tiết "Kế hoạch tích sản FPT". Mô phỏng bằng dữ liệu quá khứ thật (giá, cổ tức, vàng, tiết kiệm theo từng năm), chọn khoảng **Từ năm → Đến năm**.

Điều hướng: click 1 dòng trong bảng xếp hạng → `Tinh Lai Suat.dc.html?tool=dca&ma=<MÃ>`. Tab "Tích sản cổ phiếu" (không `ma`) quay về chế độ kỳ vọng.

## 2. Chế độ KỲ VỌNG (không `ma`)

### Inputs
- Vốn ban đầu (triệu) — `dInit`
- Góp mỗi tháng (triệu) — `dMon`
- Giá cổ phiếu hiện tại (nghìn) — `dGia`
- Tăng giá kỳ vọng (%/năm) — `dTang`
- Tỷ suất cổ tức (%/năm, tái đầu tư) — `dDiv`
- Số năm (tối đa 40) — `dNam`
- Lãi tiết kiệm so sánh (%/năm) — `dSav`
- Hiệu suất vàng (%/năm) — `dGold`, có nút **REALTIME**: tự tính CAGR từ hiệu suất vàng SJC 10/5/3/1 năm gần nhất (chọn mốc ≤ số năm mô phỏng), đồng bộ trang Giá Vàng; tắt để tự nhập.

### Mô phỏng (`_accSim`)
- Bước tháng. Giá tăng theo lãi kép tháng từ `dTang`.
- Cổ tức tháng = số CP × giá × (div/12), cộng vào tiền góp để mua thêm (DRIP).
- Chuỗi năm: vốn gốc `cArr`, giá trị `vArr`, cổ tức luỹ kế `dArr`.
- Tiết kiệm & vàng: cùng vốn + dòng góp, lãi suất phẳng `dSav`/`dGold`.

### Outputs
- Thẻ kết quả "SAU N NĂM": giá trị, vốn góp, lãi, ROI, tổng cổ tức, số CP, giá cuối kỳ.
- 2 thẻ so sánh: Gửi tiết kiệm / Nắm giữ vàng — giá trị cuối kỳ + chênh lệch (±, màu xanh/đỏ).
- Biểu đồ 4 đường (Vốn gốc / Tích sản / Tiết kiệm / Vàng), trục X = "Năm i".
- Bảng theo mốc năm 1, 3, 5, 7, 10, 15, 20, 25, 30 (≤ N).
- Bảng xếp hạng lịch sử các mã (mục 4).

## 3. Chế độ LỊCH SỬ (`?ma=<MÃ>`)

### Khởi tạo (`componentDidMount`)
- Đọc `ma` từ URL → tìm record trong `_db()` → set `dSel`, `dGia` = giá hiện tại, `dFrom` = max(năm lên sàn, 2016).
- `ma` không hợp lệ → fallback về chế độ kỳ vọng.

### Inputs
- Vốn ban đầu, góp mỗi tháng (như trên).
- **Từ năm** `dFrom`: dropdown từ năm lên sàn (chặn dưới 2006) → 2025.
- **Đến năm** `dTo`: dropdown từ `dFrom+1` → 2026. Ràng buộc: `fromY < toY`, clamp cả hai khi đổi.
- KHÔNG có input tăng giá / cổ tức / lãi tiết kiệm / vàng — tất cả lấy từ lịch sử.

### Dữ liệu lịch sử
- `_db()`: mỗi mã = [mã, năm lên sàn, giá hiện tại (nghìn), CAGR giá %/năm, tỷ suất cổ tức cơ sở %/năm, màu logo]. 10 mã minh hoạ (FPT, VNM, HPG, VCB, MWG, MBB, SSI, GAS, REE, VIC).
- `_histTables()`: bảng %/năm theo từng năm 2006–2026 cho:
  - `sav` — lãi tiết kiệm 12T
  - `gold` — biến động giá vàng SJC
  - `dev` — độ lệch thị trường chung (dùng tạo biến động giá cổ phiếu từng năm)
- Lợi suất cổ phiếu năm y (`_stockRet`) = CAGR mã + `dev[y]` + nhiễu định danh theo mã (hash, ±5) → mỗi mã có đường giá riêng, tái lập được.
- Tỷ suất cổ tức năm y (`_divYield`) = base × hệ số 0.6–1.4 theo (hash mã + năm) → mô phỏng lịch sử chi trả không đều.
- **Neo giá tại 2026** = giá hiện tại, suy ngược về quá khứ bằng lợi suất từng năm — giá cuối kỳ luôn khớp giá thật hôm nay.

> Khi có nguồn dữ liệu thật (API/CSV lịch sử giá + cổ tức), thay `_stockRet`/`_divYield` bằng lookup trực tiếp; interface giữ nguyên.

### Mô phỏng (`_accSimHist`)
- Với mỗi năm from+1 → to: nội suy giá theo tháng từ lợi suất năm, cổ tức tháng theo `_divYield` năm đó, DRIP như trên.
- Lưu `years` (nhãn năm thật cho trục X và bảng).

### So sánh lịch sử (`_rateSim`)
- Tiết kiệm & vàng: cùng dòng tiền, lãi suất **từng năm** từ `_histTables()`, kèm nhãn "· lịch sử (TB x%/năm)".

### Outputs
- Header: badge mã + màu logo + giá hiện tại; tiêu đề "Kế hoạch tích sản <MÃ>".
- Thẻ kết quả "KẾT QUẢ 2016 → 2026 (10 NĂM)".
- 2 thẻ so sánh tiết kiệm/vàng theo lịch sử.
- Biểu đồ: trục X = năm thật (2016, 2017, …).
- Bảng theo năm thật, bước = ⌈N/10⌉, luôn gồm năm cuối.

## 4. Bảng xếp hạng lịch sử (`_histVals`, hiển thị ở chế độ kỳ vọng)

- Inputs: vốn ban đầu `hInit`, góp tháng `hMon`, ô lọc mã `hCode`, chips khoảng thời gian: Từ khi lên sàn / 3 / 5 / 10 / 15 năm.
- Mỗi mã: mô phỏng nhanh bằng `_accSim` (CAGR + cổ tức từ `_db`), suy giá quá khứ từ CAGR.
- Cột: mã, năm lên sàn, giá, mốc bắt đầu, vốn góp, giá trị, lãi (pill xanh/đỏ), ROI. Sort theo ROI giảm dần. Row đang chọn highlight.
- Click row → điều hướng sang chế độ lịch sử của mã đó.

## 5. Template — render có điều kiện

- `isDca` bật panel DCA; bên trong tách 2 nhánh `hasMa` / `noMa` (sc-if).
- Nhánh `noMa`: inputs kỳ vọng đầy đủ + khối vàng REALTIME + bảng xếp hạng.
- Nhánh `hasMa`: header mã, 2 dropdown năm, không có inputs giả định, không bảng xếp hạng.
- Các khối dùng chung (kết quả, 2 thẻ so sánh, chart `ec-dca`, bảng năm): 1 markup, nội dung đổ từ object `mode` trong `_dcaVals` (nhãn `dcaResultLb`, `dSavCardLb`, `dGoldCardLb`, rows `dcaRows`…).

## 6. Ràng buộc & edge cases

- `toY` clamp [listed+1, 2026]; `fromY` clamp [listed, toY−1].
- Năm lên sàn < 2006 → chặn tại 2006 (giới hạn bảng lịch sử).
- Input rỗng/âm → fallback mặc định (`num(v, default)`).
- `dNam` tối đa 40 năm (chế độ kỳ vọng).
- ROI = lãi / vốn góp; vốn góp = 0 → ROI 0.
- Đổi `dFrom` có thể làm `dTo` ≤ `dFrom` → clamp trong `_dcaSim`, dropdown `toOpts` tính lại từ `fromY+1`.
- Định dạng tiền: ≥ 1000 triệu → "x,xx tỷ đồng", ngược lại "x triệu đồng" (`fmtM`).

## 7. Việc còn lại / mở rộng

- [ ] Nối dữ liệu cổ tức tiền mặt thật theo từng năm (thay `_divYield`).
- [ ] Nối giá lịch sử thật (thay `_stockRet` + neo giá).
- [ ] Cân nhắc thêm VN-Index làm đường so sánh thứ 5.
- [ ] Kiểm thử điều hướng: tab ↔ `?tool=dca` ↔ `?ma=`, back/forward giữ state.
