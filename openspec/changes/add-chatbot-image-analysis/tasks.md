# Tasks — Upload ảnh phân tích trong chatbot

## Phase 1 — Backend: model + storage ✅ DONE
- [x] T1.1 Model `MessageAttachment` (`chatbot/models/message_attachment.py`) + export ở `models/__init__.py`.
- [x] T1.2 Migration `0005_messageattachment` (viết tay — Django chạy trong Docker).
- [x] T1.3 Hằng số folder/limit ảnh (trong model) + validate loại/dung lượng ở serializer + `FileSizeValidator(10)`.

## Phase 2 — Backend: endpoint upload + gắn vào message ✅ DONE
- [x] T2.1 Serializer + view `POST /api/chat/attachments` (multipart, auth) → trả `{id, url}`; đăng ký `urls.py`.
- [x] T2.2 `ChatRequestSerializer` thêm `attachment_ids`; `ChatView` nạp & kiểm tra quyền sở hữu (owner + chưa gắn message).
- [x] T2.3 `ChatRequest` io_model (`attachments`) + `attach_to_message` khi tạo user message.
- [x] T2.4 `MessageSerializer` trả kèm `attachments` (id, url) cho lịch sử.

## Phase 3 — Backend: assistant vision ✅ DONE
- [x] T3.1 Helper `attachment_to_data_uri` / `attachments_to_data_uris` (`chatbot/agents/utils/image.py`).
- [x] T3.2 `StockAssistant.stream(images=...)`: content multimodal + route `gpt-4o`/`gpt-4o-mini` (không mutate singleton).
- [x] T3.3 `convert_to_openai_format`: dựng multimodal cho message cũ có ảnh (prefetch attachments).
- [x] T3.4 `ChatStreamingResponseHandler`: encode + truyền ảnh lượt hiện tại vào `stream`.
- [x] T3.5 Cập nhật `SYSTEM_MESSAGE` (hướng dẫn phân tích chart/BCTC/nhận diện mã).
- [x] T3.6 Unit test (`test_image_attachment.py`) — 12 test (SimpleTestCase, DB-free).

## Phase 4 — Frontend (`tdk-capital-fe`) ✅ DONE
- [x] T4.1 `ChatInput.tsx`: nút đính ảnh + kéo-thả + dán clipboard + preview thumbnail (xóa được), validate type/size client-side.
- [x] T4.2 `useUploadChatAttachment()` (`POST /api/attachments`) + `getChatOutput` gửi `attachment_ids`; disable gửi khi đang upload, hủy gửi nếu upload lỗi.
- [x] T4.3 `ChatAttachmentGrid` + `ChatImageLightbox` render trong `UserMessage`; lịch sử hiển thị ảnh từ `attachments`. tsc/lint/build đều pass.
- Ghi chú: `apiClient` bỏ header `Content-Type` khi body là FormData (bug multipart). Route thực tế KHÔNG có prefix `/chat/` — là `/api/attachments`, `/api/chat`, `/api/chat-history/<uuid>`.

## Phase 5 — Kiểm thử & hoàn tất
- [ ] T5.1 Chạy `python manage.py test chatbot` trong Docker — toàn bộ pass. (Chưa chạy được ở máy hiện tại: không có Docker/Django local.)
- [ ] T5.2 Lint/format (ruff/flake8 nếu có), build Docker.
- [ ] T5.3 Kiểm thử tay: upload chart → phân tích; upload BCTC → trích số; đa lượt giữ ngữ cảnh ảnh.
