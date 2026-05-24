// src/pages/admin/AdminPage.tsx
import { useState, useEffect } from "react";
import { useAuthStore } from "../../store/useAuthStore";
import { AppLayout } from "../../layout/AppLayout";
import { DocumentList } from "../../features/admin/component/DocumentList"; 
import { UploadZone } from "../../features/admin/component/UploadZone";
import { ChatSession } from "../../features/chat/chatdashboard";
import { chatService } from "../../services/chatService";

export function AdminPage() {
  // Lấy hàm Đăng xuất từ store
  const logout = useAuthStore((state) => state.logout);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // Fetch lịch sử chat từ API
  const [adminSessions, setAdminSessions] = useState<ChatSession[]>([]);

  useEffect(() => {
    if (isAuthenticated) {
      chatService.fetchThreads()
        .then((data: any) => setAdminSessions(data))
        .catch(err => console.error("Error fetching threads in admin:", err));
    }
  }, [isAuthenticated]);

  return (
    <AppLayout sessions={adminSessions} onNewChat={() => {}}>
      <div className="max-w-4xl mx-auto space-y-8 py-10">
        
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white font-mono">QUẢN TRỊ HỆ THỐNG</h1>
            <p className="text-zinc-400 mt-2">Quản lý tài liệu và cấu hình hệ thống RAG.</p>
          </div>
          {/* Nút Đăng xuất */}
          <button 
            onClick={logout}
            className="flex items-center gap-2 px-4 py-2 bg-red-600/20 text-red-400 border border-red-600/30 rounded-lg hover:bg-red-600/30 transition-colors text-sm font-medium"
          >
            Đăng xuất
          </button>
        </div>

        <UploadZone />
        <DocumentList />

      </div>
    </AppLayout>
  );
}