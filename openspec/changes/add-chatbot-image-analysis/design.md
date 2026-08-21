# Design — Upload ảnh phân tích trong chatbot

## Luồng dữ liệu

```
FE: chọn ảnh ──POST /api/chat/attachments/ (multipart)──▶ lưu media/chat_attachments/, trả {id,url}
FE: POST /api/chat/ {chat_id, user_input, attachment_ids:[uuid]}
       │
   ChatView → gắn attachment vào user Message → ChatStreamingResponseHandler
       │
   convert_to_openai_format(history)  ──▶ message cũ có ảnh → content multimodal (base64)
   StockAssistant.stream(history, user_input, images=current_images, user_id)
       │  có ảnh (bất kỳ đâu) → model=gpt-4o, else gpt-4o-mini
       │  content lượt user = [ {type:text}, {type:image_url, image_url:{url:"data:...base64"}} ]
       └─ tool-calling loop giữ nguyên → stream SSE
```

## Model `MessageAttachment`

`chatbot/models/message_attachment.py`
- Kế thừa `UuidModel`, `DateTimeModel`, `SoftDeleteModel`, `FileBaseModel`.
- `message = FK(Message, related_name="attachments", null=True)` — null cho tới khi tin nhắn được tạo (upload xảy ra trước khi gửi).
- `owner = FK(User)` — để kiểm tra quyền sở hữu khi gắn vào request.
- `image = ImageField(upload_to="chat_attachments/")` dùng default local storage (KHÔNG set `storage=CustomStorage`).
- `db_table = "message_attachment"`.
- Migration: `chatbot/migrations/0005_message_attachment.py`.

## Endpoint upload

`POST /api/attachments` — `IsAuthenticated`, multipart field `image`. (chatbot.urls mount tại `/api/`.)
- Validate: content-type ∈ {png, jpeg, webp, gif}; size ≤ 10MB (`FileSizeValidator` / `common.constant.storage`).
- Tạo `MessageAttachment(owner=request.user, image=file)`; message=null.
- Trả `SuccessResponse({id, url})` với `url` = `image.url` (media-proxy hoặc MEDIA_URL).
- Đăng ký trong `chatbot/urls.py`.

## Chat request + gắn attachment

- `ChatRequestSerializer`: thêm `attachment_ids = ListField(child=UUIDField, required=False, default=list)`.
- `ChatView.post`: sau khi tạo/lấy chat, nạp `MessageAttachment.objects.filter(id__in=attachment_ids, owner=request.user, message__isnull=True)`; nếu thiếu id / không thuộc user → 400.
- `ChatRequest` io_model: thêm `attachments: list` (đối tượng attachment của lượt hiện tại).
- Khi `create_user_message`: sau khi có `Message`, gán `message` FK cho các attachment (bulk update). Bảo đảm ảnh gắn vào đúng message để lịch sử sau này dựng lại được.

## Encode ảnh → base64

`chatbot/agents/utils/image.py` (mới) hoặc helper trong assistant:
- `attachment_to_data_uri(attachment) -> str`: đọc `attachment.image.open("rb").read()` → `base64.b64encode` → `f"data:{mime};base64,{b64}"`. mime suy từ `file_type`/đuôi file.
- Đọc từ local storage (`.image.open()`), không tải S3.

## `StockAssistant.stream()`

- Chữ ký: `stream(self, history, user_input, images=None, user_id=None)` — `images` là list data-URI của lượt hiện tại.
- Model động theo hội thoại: nếu `images` hoặc bất kỳ message history nào chứa `image_url` → `model = "gpt-4o"`, else `"gpt-4o-mini"`. (Có thể truyền cờ `has_history_image` từ handler, hoặc kiểm tra trong messages đã dựng.)
- Dựng lượt user hiện tại:
  - Nếu có `images`: `content = [{"type":"text","text":user_input}] + [{"type":"image_url","image_url":{"url":u}} for u in images]`.
  - Nếu không: `content = user_input` (giữ nguyên hành vi cũ).
- Vòng lặp tool-calling và stream giữ nguyên. `_assistant_msg_to_dict` không đổi.

## `convert_to_openai_format` (lịch sử)

- Với mỗi user `Message` có `attachments`: dựng `content` multimodal = text + các `image_url` base64 (đọc từ attachment). Message bot và message không ảnh giữ dạng text như cũ.
- Prefetch `attachments` khi query messages để tránh N+1.

## System prompt (bổ sung)

Thêm mục hướng dẫn khi có ảnh:
- Chart giá → nhận diện xu hướng, hỗ trợ/kháng cự, mô hình nến, khối lượng; đưa nhận định kỹ thuật.
- Bảng/BCTC → trích số liệu rồi phân tích/tính toán, nêu rõ con số đọc được.
- Nếu nhận ra mã cổ phiếu → có thể gọi tool (`search_symbol`, `get_stock_quote`, `get_technical_analysis`...) để lấy dữ liệu thật đối chiếu.
- Nếu ảnh mờ/không đọc được → nói rõ, không bịa.
- Luôn nhắc "chỉ mang tính tham khảo".

## Frontend (`tdk-capital-fe`)

- Ô nhập chat: nút kẹp giấy (`<input type=file accept=image/*>`), hỗ trợ kéo-thả & dán clipboard (`paste` event → File).
- State ảnh đính kèm (list) + preview thumbnail có nút xóa.
- Khi gửi: `Promise.all` upload từng ảnh → thu `id[]` → gọi API chat với `attachment_ids`. Disable nút gửi khi đang upload.
- Render message user: nếu có ảnh → hiển thị thumbnail (grid), click mở lightbox. Lịch sử tải kèm URL ảnh từ message serializer (bổ sung `attachments` vào `MessageSerializer`).

## Error handling

- Upload sai loại/quá dung lượng → 400 message rõ (dùng exception chuẩn `common/custom/exceptions.py`).
- `attachment_id` không tồn tại / không thuộc user / đã gắn message khác → 400.
- Lỗi đọc file / vision API → đi qua SSE `end_by_error` sẵn có.

## Testing

- Unit (`chatbot/tests/test_image_attachment.py`):
  - Upload: chấp nhận png hợp lệ; từ chối file quá lớn / sai loại.
  - Gắn attachment vào message; chặn attachment của user khác.
  - `attachment_to_data_uri` sinh đúng tiền tố `data:image/...;base64,`.
  - `stream` route `gpt-4o` khi có ảnh, `gpt-4o-mini` khi không (mock OpenAI, assert `model` + cấu trúc `content`).
  - `convert_to_openai_format` dựng multimodal cho message cũ có ảnh.
- E2E (nếu có hạ tầng Playwright): upload ảnh chart → nhận phân tích, thumbnail hiển thị.
