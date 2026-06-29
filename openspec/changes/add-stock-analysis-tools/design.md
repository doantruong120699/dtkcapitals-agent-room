# Design — Công cụ phân tích chatbot

## Nguyên tắc
- Mỗi tool là 1 hàm trong `chatbot/agents/tools/analysis_tools.py`, gọi ORM, trả JSON gọn (default=str), xử lý "thiếu dữ liệu" tường minh — giống các tool hiện có.
- Dùng `pandas` (đã có) để tính chỉ báo kỹ thuật; không thêm dependency.
- Không migration: chỉ đọc bảng đã có.

## Tool 1 — get_technical_analysis(symbol, days=120)
- Nguồn: `stock_price_history` lọc theo `symbol`, sort tăng theo `trading_date`, lấy N phiên gần nhất.
- Tính (pandas): SMA20/50/200 (nếu đủ), EMA12/26, RSI(14), MACD(12,26,9), Bollinger(20,2), hỗ trợ/kháng cự (min/max gần nhất), xu hướng (giá vs SMA50/200).
- Sinh tín hiệu: RSI >70 quá mua / <30 quá bán; MACD cắt signal; giá cắt MA.
- Trả: giá mới nhất + mốc ngày + các chỉ báo (làm tròn) + danh sách tín hiệu ngắn.
- Cần tối thiểu ~15 phiên; nếu ít hơn, trả thông báo thiếu dữ liệu.

## Tool 2 — screen_stocks(min_pe?, max_pe?, min_roe?, max_pb?, min_market_cap?, exchange?, industry?, limit=15)
- Lấy **bản ghi tài chính mới nhất mỗi mã** bằng Postgres `DISTINCT ON (stock_id)` + `order_by(stock_id, -year_report, -length_report)`, `select_related('stock')`.
- Lọc trong Python theo tiêu chí (pe/pb/roe/market_cap, `stock.exchange`, từ khóa ngành trong `organ_name`).
- Sắp theo vốn hóa giảm dần, cắt `limit` (tối đa 50).
- ROE nhập dạng % (vd 15) — so với dữ liệu (chuẩn hóa nếu cần).

## Tool 3 — compare_stocks(symbols: list[str])
- Tối đa 5 mã. Mỗi mã: tài chính mới nhất (`pe, pb, roe, roa, eps, dividend_yield, market_cap, revenue, net_profit`) + giá gần nhất (`stock_latest_price`).
- Trả mảng song song để LLM trình bày bảng so sánh.

## Tool 4 — get_foreign_flow(symbol, days=20)
- Nguồn: `stock_price_history` các cột `foreign_buy_val_total`, `foreign_sell_val_total` (và volume tương ứng).
- Net mỗi ngày = buy_val − sell_val; trả chuỗi theo ngày + tổng net N phiên + nhận định ròng mua/bán.

## Tích hợp
- Đăng ký vào `ANALYSIS_TOOLS` trong `analysis_tools.py`, gộp vào registry tại `tools/__init__.py`.
- Bổ sung mô tả năng lực phân tích vào `SYSTEM_MESSAGE` của assistant; nhắc kèm disclaimer + mốc thời gian.

## Rủi ro
- Chỉ báo kỹ thuật cần đủ phiên; thiếu thì báo rõ.
- Screener quét ~1600 mã trong Python — chấp nhận được; có hard cap + chỉ lấy cột cần.
- Giá lịch sử cập nhật theo worker; tín hiệu mang tính tham khảo (ghi disclaimer).
