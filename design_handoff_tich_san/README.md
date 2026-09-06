# Handoff: Tích sản cổ phiếu — 2 chế độ (Kỳ vọng / Lịch sử)

## Overview
Công cụ mô phỏng tích sản cổ phiếu (DCA + tái đầu tư cổ tức) trong app DTK Capital, gồm 2 chế độ:
1. **Kỳ vọng** (`?tool=dca`) — người dùng nhập giả định tương lai (tăng giá, cổ tức, số năm, lãi tiết kiệm, vàng REALTIME), kèm bảng backtest "Nếu bạn đã tích sản trong quá khứ?" cho mọi mã.
2. **Lịch sử** (`?tool=dca&ma=FPT`) — trang chi tiết theo mã, mô phỏng bằng dữ liệu quá khứ thật từng năm (giá, cổ tức đã chia, lãi tiết kiệm, vàng SJC), chọn khoảng Từ năm → Đến năm.

## About the Design Files
Các file trong gói này là **design reference viết bằng HTML** (Design Component prototype) — thể hiện look & behavior dự kiến, KHÔNG phải production code để copy nguyên. Nhiệm vụ là **tái tạo thiết kế này trong môi trường codebase đích** (React/Vue/Next…, dùng pattern và thư viện sẵn có). Nếu chưa có codebase, chọn framework phù hợp (khuyến nghị React + ECharts) và implement theo tài liệu này.

## Fidelity
**High-fidelity**: màu, typography, spacing, copy, states là final. Tái tạo pixel-perfect bằng hệ thống component sẵn có của codebase.

## Tài liệu chính
- `IMPLEMENTATION-Tich-San.md` — **đọc trước tiên**: đầy đủ business logic, toàn bộ code engine JS, template HTML và CSS.
- `SPEC-Tich-San-Dual-Mode.md` — spec thuần logic (inputs/outputs, ràng buộc, edge cases).
- `Tinh Lai Suat.dc.html` — prototype nguồn (cả 3 tool: Lãi kép / Mua vs Thuê / Tích sản).
- `fv-lib.js` — helper format số, palette, boot ECharts.
- `dtk-capital.css` — design tokens (CSS variables) + keyframes.

## Screens
1. **Tích sản — Kỳ vọng**: cột trái form inputs + thẻ kết quả; cột phải 4 stat cards, chart 4 đường (Vốn gốc/Tích sản/Tiết kiệm/Vàng), bảng mốc năm; dưới cùng bảng backtest có filter mã + chips khoảng thời gian, sort theo ROI, click row → điều hướng chế độ lịch sử.
2. **Tích sản — Lịch sử (theo mã)**: header badge mã + màu logo, banner "Đang mô phỏng theo <MÃ>", 2 dropdown Từ năm/Đến năm (KHÔNG có input giả định), chart trục X là năm thật, 2 thẻ so sánh tiết kiệm/vàng có nhãn "· lịch sử (TB x%/năm)".

## Business logic (tóm tắt — chi tiết + code trong IMPLEMENTATION-Tich-San.md)
- Mô phỏng bước tháng, DRIP: cổ tức tháng = shares × giá × (div%/12), mua thêm ngay.
- Chế độ lịch sử: **neo giá 2026 = giá hiện tại**, suy ngược quá khứ theo lợi suất từng năm; lợi suất = CAGR mã + độ lệch thị trường năm + nhiễu hash mã. Khi có dữ liệu thật → thay 2 hàm `_stockRet`/`_divYield` bằng lookup, interface giữ nguyên.
- Ràng buộc: toY ∈ [listed+1, 2026], fromY ∈ [listed, toY−1], listed chặn dưới 2006, dNam ≤ 40.
- Đơn vị: tiền = triệu VND, giá = nghìn VND; format ≥1000 triệu → "x,xx tỷ đồng".

## State
Xem `state = {…}` và `componentDidMount` trong IMPLEMENTATION-Tich-San.md §3. URL là nguồn truth cho `tool` và `ma`.

## Design tokens
CSS variables trong `dtk-capital.css`: --bg, --panel, --panel2, --border, --border2, --hair, --text, --muted, --faint, --green (#3ddc97), --red, --active, --activeb, --upg. Series chart: #4c6ef5 (vốn), #3ddc97 (cổ phiếu), #8b93ad (tiết kiệm), #d4a017 (vàng). Font: Be Vietnam Pro (Google Fonts). Radius 9–14px, border 1px solid var(--border).

## Cách chạy với Claude Code
1. Giải nén gói này vào repo (hoặc thư mục riêng cạnh repo).
2. Mở Claude Code tại repo đích và prompt, ví dụ:
   > Đọc design_handoff_tich_san/README.md và IMPLEMENTATION-Tich-San.md, rồi implement công cụ "Tích sản cổ phiếu" 2 chế độ vào app này theo đúng pattern hiện có của codebase. Dùng ECharts (hoặc chart lib sẵn có) cho biểu đồ. Giữ nguyên business logic trong tài liệu, tái tạo UI pixel-perfect theo Tinh Lai Suat.dc.html.
3. Việc còn lại sau khi port: nối dữ liệu giá + cổ tức lịch sử thật (thay `_stockRet`/`_divYield`), test điều hướng ?tool=dca ↔ ?ma=.

## Files
- README.md (file này)
- IMPLEMENTATION-Tich-San.md
- SPEC-Tich-San-Dual-Mode.md
- Tinh Lai Suat.dc.html
- fv-lib.js
- dtk-capital.css
