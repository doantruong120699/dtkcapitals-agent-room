# Proposal — Upload ảnh phân tích trong chatbot

## Why

Chatbot hiện chỉ nhận text. Người dùng thường có sẵn ảnh chụp màn hình **chart giá**, **báo cáo tài chính**, **bảng số liệu** và muốn hỏi trực tiếp trên ảnh đó. `gpt-4o-mini` (model đang dùng) đã hỗ trợ vision, nên bổ sung khả năng "thị giác" cho assistant là khả thi mà không đổi kiến trúc tool-calling hiện có.

## What Changes

Cho phép đính ảnh vào tin nhắn chat. Model vision đọc ảnh, phân tích, và vẫn có thể gọi tool sẵn có (vd nhận ra mã từ chart → `get_stock_quote` lấy dữ liệu thật để đối chiếu).

- **Lưu trữ**: ảnh lưu vào **local media storage** của Django (`media/chat_attachments/`), KHÔNG dùng S3. Khi gọi OpenAI thì đọc file → encode **base64** data-URI gửi cho model (không phụ thuộc URL public).
- **Model routing**: hội thoại có bất kỳ ảnh nào (lượt hiện tại hoặc lịch sử) → dùng `gpt-4o`; text thuần từ đầu → `gpt-4o-mini`.
- **Lịch sử đa lượt**: ảnh ở các lượt cũ **vẫn được gửi lại** cho model để giữ ngữ cảnh (không chỉ hiển thị).
- **Endpoint upload riêng** để endpoint chat SSE vẫn nhận JSON.

## What Changes (BE)

- Model mới `MessageAttachment` (FK → `Message`, kế thừa `FileBaseModel`/`UuidModel`/`SoftDeleteModel`), field `image` (FileField → `media/chat_attachments/`). → 1 migration.
- Endpoint `POST /api/attachments` (multipart, auth): validate loại (`png/jpeg/webp/gif`) + dung lượng ≤10MB, lưu local, trả `{id, url}`. (chatbot.urls mount tại `/api/`, không có prefix `/chat/`.)
- Chat request thêm `attachment_ids: list[uuid]` (optional); serializer kiểm tra ảnh thuộc về user; gắn attachment vào `Message` khi lưu.
- `StockAssistant.stream()`: nhận `images`, dựng nội dung user multimodal (text + `image_url` base64), route model theo có/không có ảnh.
- `ChatHistoryService.convert_to_openai_format()`: dựng lại nội dung multimodal cho message cũ có ảnh (đọc attachment → base64).
- `SYSTEM_MESSAGE`: hướng dẫn phân tích chart / trích số BCTC / nhận diện mã → gọi tool.
- Unit test.

## What Changes (FE — `tdk-capital-fe`)

- Nút đính ảnh (kẹp giấy) + kéo-thả + dán clipboard ở ô nhập chat.
- Preview thumbnail trước khi gửi (xóa được); upload ảnh → lấy `id` → gửi kèm POST chat.
- Render tin nhắn user có thumbnail ảnh; click phóng to; lịch sử hiển thị lại ảnh đã lưu.

## Impact

- Affected (BE): `chatbot/models/`, `chatbot/serializers/`, `chatbot/views/`, `chatbot/urls.py`, `chatbot/services/`, `chatbot/agents/assistant.py`, `chatbot/migrations/`, `chatbot/tests/`.
- Affected (FE): components ô nhập chat + render message + service gọi API chat.
- Reuse: `FileBaseModel`, `FileSizeValidator`, default local media storage, SSE contract giữ nguyên (chỉ thêm field request).
- Chi phí: gửi lại toàn bộ ảnh mỗi lượt làm token gpt-4o tăng theo số ảnh tích lũy — chấp nhận; có thể thêm cap "N ảnh gần nhất" ở phase sau nếu cần.
- Out of scope: phân tích PDF nhiều trang, OCR chuyên dụng, video, chỉnh sửa ảnh.
