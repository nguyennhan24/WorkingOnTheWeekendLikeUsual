// src/pages/admin/AdminPage.tsx
import { ToastProvider, ToastViewport } from "../../component/common/Toast/Toast";
import { DocumentList } from "../../features/admin/component/DocumentList"; 
import { UploadZone } from "../../features/admin/component/UploadZone";
import { useAuthStore } from "../../store/useAuthStore";
import { Button } from "../../component/common/Button/Button";

export function AdminPage() {
  // Lấy hàm Đăng xuất từ Đám mây ra
  const logout = useAuthStore((state) => state.logout);

  return (
    <ToastProvider swipeDirection="right">
      <div className="min-h-screen bg-slate-50 p-10 font-sans text-slate-900">
        <div className="mx-auto max-w-4xl space-y-8">
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Quản Trị Tài Liệu</h1>
              <p className="mt-2 text-slate-500">Khu vực dành riêng cho Admin.</p>
            </div>
            {/* Nút Đăng xuất */}
            <Button variant="outline" onClick={logout}>Đăng xuất</Button>
          </div>

          <UploadZone />
          <DocumentList />

        </div>
      </div>
      <ToastViewport />
    </ToastProvider>
  );
}