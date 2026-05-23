# Kế hoạch Hoàn thiện Tính năng Frontend

Dựa trên quá trình rà soát toàn bộ source code frontend (layout, router, components), tôi đã phát hiện một số tính năng đang bị thiếu, nút bấm bị "liệt" (chưa gắn sự kiện), và các trải nghiệm người dùng (UX) chưa hoàn chỉnh.

Mục tiêu của kế hoạch này là bổ sung các tính năng thiết yếu để biến ứng dụng từ trạng thái "hoạt động được" thành "sản phẩm hoàn thiện".

## User Review Required

> [!IMPORTANT]  
> Xin vui lòng xem xét danh sách các tính năng được đề xuất dưới đây và cho biết bạn muốn ưu tiên triển khai tính năng nào trước, hoặc nếu có tính năng nào bạn không muốn làm.

## Open Questions

> [!WARNING]
> 1. Tính năng "Đổi Theme" (Dark/Light mode): Hiện tại toàn bộ CSS đang code cứng với mã màu tối (bg-black, text-white). Việc làm thêm Light Mode sẽ tốn khá nhiều công sức sửa lại Tailwind classes. Bạn có muốn giữ nguyên Dark Mode làm mặc định và ẩn/xóa nút đổi theme đi không?
> 2. Chức năng Xóa Chat: Khi xóa Chat Thread, bạn muốn hiện popup xác nhận hay xóa ngay lập tức?

---

## Proposed Changes

Tôi chia các tính năng còn thiếu thành 3 nhóm độ ưu tiên:

### 1. Nhóm Ưu Tiên Cao (Critical Missing Features)

Tính năng quản lý cơ bản mà bất kỳ app AI nào cũng cần phải có:

#### [MODIFY] `frontend/src/features/chat/chatdashboard.tsx` và `AppLayout.tsx`
- **Quản lý Lịch sử Chat (Xóa Chat):** Hiện tại hệ thống tự tạo chat mới rất dễ nhưng **không có cách nào để xóa chat cũ**. Sidebar và Dashboard sẽ bị rác theo thời gian.
- **Sửa:** Thêm icon Xóa (Trash) bên cạnh mỗi Chat Session, gọi API Xóa Chat (cần tạo thêm API endpoint backend nếu chưa có) và cập nhật UI.

#### [MODIFY] `frontend/src/features/chat/chatwindow.tsx`
- **Khắc phục lỗi reset Model Selection:** Hiện tại khi bạn đổi sang model khác (ví dụ `gemini-2.5-flash-lite`), backend đã lưu cấu hình. Tuy nhiên khi reload trang, UI dropdown của Frontend không gọi API lấy model ưu tiên mà luôn hardcode hiển thị `gemini-2.5-flash` (dòng 41).
- **Sửa:** Gọi thêm API lấy thông tin `preferred_llm_model` của user lúc khởi tạo để render đúng model đang dùng.

### 2. Nhóm Nâng Cao Trải Nghiệm (UX & User Features)

#### [MODIFY] `frontend/src/layout/AppLayout.tsx`
- **Nút Menu Profile bị liệt:** Trong menu góc phải trên, các nút `Profile Settings` và `System Settings` đang là "nút chết" (không có hàm onClick, không làm gì cả).
- **Sửa:** Tạo một Modal hoặc Page nhỏ cho "Profile Settings" để user có thể đổi tên/mật khẩu, hoặc xem số lượng Token họ đã dùng.

#### [NEW] Trang "Thư Viện Tài Liệu" (Knowledge Base) cho User
- Hiện tại, chỉ có **Admin** vào được `/admin` để xem và tải lên tài liệu. 
- User thường có thể hỏi đáp RAG, nhưng họ **hoàn toàn không biết trong hệ thống đang có những tài liệu gì** để mà hỏi.
- **Giải pháp:** Tạo một trang `/documents` (chỉ cho xem, không cho upload). Trang này hiển thị danh sách tên các tài liệu đã có trong Qdrant để user biết kho kiến thức đang chứa những gì. Cập nhật Sidebar để thêm nút dẫn vào trang này.

### 3. Nhóm Tối Ưu Giao Diện (UI Cleanup)

#### [MODIFY] `frontend/src/layout/AppLayout.tsx`
- Nút Moon/Sun (Đổi Dark/Light mode) đang bị "liệt". Giải pháp tối ưu nhất là xóa nút này đi vì app đang dùng giao diện Dark-theme rất đẹp, hoặc phải thêm thư viện `next-themes` để xử lý triệt để.

## Verification Plan

### Automated / API Tests
- Viết endpoint `DELETE /api/v1/chat/threads/{id}` ở backend và test bằng Postman.
- Viết endpoint `GET /api/v1/users/me` để lấy thông tin profile & token đã dùng.

### Manual Verification
- Đăng nhập tài khoản User thường: 
  - Thử chọn một Model khác, reload trang xem Model đó còn được giữ nguyên trên UI không.
  - Xem thử danh sách tài liệu đang có trong hệ thống.
  - Thử Xóa một cuộc trò chuyện nháp.
  - Click vào Profile Settings xem có hiện thông tin không.
