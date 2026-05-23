# Changelog

Tất cả những thay đổi quan trọng đối với dự án này sẽ được ghi chép lại trong file này.

## [Unreleased] - Ngày 21 Tháng 05 Năm 2026

### Added (Thêm mới)
- **Tạo tài khoản (Registration):** Thêm tính năng đăng ký tài khoản cho người dùng.
  - Backend: Thêm API endpoint `POST /api/v1/auth/register` trong `backend/app/routers/auth.py`. Endpoint nhận `email`, `username`, `password`, thực hiện băm mật khẩu và lưu vào DB với `role="user"`.
  - Frontend: Thêm component `Register` ở `frontend/src/features/auth/Register.tsx`. Giao diện được thiết kế theo phong cách Dark Mode và Glassmorphism hiện đại.
  - Frontend: Đăng ký route `/register` trong `frontend/src/App.tsx`.
  - Frontend Service: Bổ sung phương thức `register` vào `frontend/src/services/authService.ts`.

- **Dropdown Menu Avatar:** Thêm menu thả xuống cho khu vực Avatar người dùng ở góc trên bên phải màn hình (Header).
  - Avatar hiển thị hai chữ cái đầu tiên trong tên người dùng.
  - Dropdown chứa các chức năng: Profile Settings, System Settings, Subscription Plan, và Sign Out (Đăng xuất).

- **Admin Dashboard (RAG Management):** Thiết kế lại hoàn toàn trang Quản trị (`AdminPage.tsx`) với giao diện Tabs chuyên nghiệp.
  - **Overview Tab:** Bổ sung các Card thống kê (Vector DB Status) báo cáo tổng vector, collection và tình trạng Qdrant.
  - **Overview Tab:** Thêm bảng thống kê số Token đã sử dụng thực tế của từng mô hình LLM thông qua API `/api/v1/admin/models/usage`.
  - **Users Tab:** Xóa bỏ phần cấu hình RAG (Settings Tab) và thay bằng bảng Quản lý danh sách Người dùng, bao gồm thông tin Role và số Token mà mỗi user đã tiêu thụ thông qua API `/admin/users/`.
  - **Cải thiện UI:** Áp dụng hệ thống thiết kế Glassmorphism, đổ bóng và hiệu ứng chuyển đổi siêu mượt theo chuẩn Shadcn UI.
  
- **Token Tracking (Backend):** Bổ sung chức năng đếm và theo dõi Token từ API LLM (Google Gemini).
  - Sử dụng LangGraph `create_react_agent` thay cho Agent cũ.
  - Xử lý bắt `usage_metadata` từ sự kiện `on_chat_model_end` và lưu vào Database trong `app.models`.

- **Model Selector trong Chat:** Thêm tính năng Dropdown cho phép người dùng xem Model đang sử dụng và tuỳ chọn thay đổi Model khác ngay tại Header giao diện Chat.

### Changed (Thay đổi)
- **Cải thiện UI/UX trang Đăng nhập (Login):** Cập nhật thiết kế của `Login.tsx` từ nền sáng cơ bản sang phong cách Dark Mode và Glassmorphism có hiệu ứng nền (Background Effects) tương đồng với tổng thể hệ thống, tạo trải nghiệm ấn tượng hơn. Thay đổi luồng điều hướng sau đăng nhập từ `/admin` sang trang chủ `/`.
- **Phân Quyền Thanh Điều Hướng (Sidebar):** Xử lý hiển thị điều kiện trong `frontend/src/layout/AppLayout.tsx`. Các nút "Users List", "Admin Panel", và "Founder" chỉ hiển thị với tài khoản có `role === 'admin'`. Các tài khoản thông thường (User) sẽ không thấy những menu này.
- **Tổ chức lại Sidebar:** Di chuyển chức năng "System Settings" từ Sidebar lên Avatar menu để tối ưu không gian hiển thị và hợp lý hóa các cài đặt mang tính hệ thống/cá nhân.

### Fixed (Sửa lỗi)
- Sửa lỗi điều hướng trang không nhất quán, hiện tại Sign Out hoạt động chuẩn xác và đưa người dùng về trang Đăng nhập (`/login`).
- Sửa lỗi **"Empty response from server"**: Chuyển đổi Agent Executor sang LangGraph để hỗ trợ streaming chuẩn và bắt lỗi mượt mà hơn, đảm bảo hệ thống không phản hồi kết quả rỗng khi mới khởi tạo phiên chat.
