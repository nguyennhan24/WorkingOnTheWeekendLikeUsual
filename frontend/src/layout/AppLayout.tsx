import React, { useState } from "react";
import { Menu, MessageSquare, Files, Settings, User } from "lucide-react";
import { Button } from "../component/common/Button/Button";
import { Input } from "../component/common/Input/Input";
import { clsx } from "clsx";

interface AppLayoutProps {
  children: React.ReactNode; // Phần ruột sẽ được nhét vào giữa
}

export const AppLayout = ({ children }: AppLayoutProps) => {
  // Trạng thái đóng/mở thanh Sidebar bên trái
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  return (
    // Toàn bộ màn hình: Cao bằng 100vh, không cho cuộn ngang dọc ở ngoài cùng
    <div className="flex h-screen w-full overflow-hidden bg-white font-sans text-slate-900">
      
      {/* ================= SIDEBAR (CỘT TRÁI) ================= */}
      <aside
        className={clsx(
          "flex h-full flex-col border-r border-slate-200 bg-slate-50 transition-all duration-300 ease-in-out",
          isSidebarOpen ? "w-64" : "w-0 overflow-hidden opacity-0" // Hiệu ứng trượt thu gọn y hệt Gemini
        )}
      >
        {/* Nút Tạo Chat mới */}
        <div className="p-4">
          <Button variant="outline" className="w-full justify-start rounded-full border-slate-300 bg-white hover:bg-slate-100">
            <MessageSquare className="mr-2 h-4 w-4" />
            Đoạn chat mới
          </Button>
        </div>

        {/* Danh sách tính năng / Lịch sử */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          <p className="px-2 text-xs font-semibold text-slate-500 mb-2">TÀI LIỆU RAG</p>
          <button className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 transition-colors">
            <Files className="h-4 w-4 text-slate-500" /> Báo cáo tài chính Q1
          </button>
          <button className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 transition-colors">
            <Files className="h-4 w-4 text-slate-500" /> Hướng dẫn nội bộ 2026
          </button>
        </div>

        {/* Khu vực Cài đặt ở dưới đáy */}
        <div className="border-t border-slate-200 p-4">
          <button className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 transition-colors">
            <Settings className="h-4 w-4 text-slate-500" /> Cài đặt hệ thống
          </button>
        </div>
      </aside>

      {/* ================= KHU VỰC BÊN PHẢI (HEADER + MAIN) ================= */}
      <div className="flex flex-1 flex-col overflow-hidden">
        
        {/* HEADER */}
        <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4">
          <div className="flex items-center gap-4">
            {/* Nút Hamburger để bật/tắt Sidebar */}
            <Button variant="secondary" size="icon" onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="rounded-full bg-transparent hover:bg-slate-100">
              <Menu className="h-5 w-5 text-slate-600" />
            </Button>
            <h1 className="text-lg font-semibold tracking-tight text-slate-800">RAG System</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:block w-64">
              <Input type="search" placeholder="Tìm kiếm trong tài liệu..." className="h-9 rounded-full bg-slate-100 border-none" />
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm font-medium text-white">
              <User className="h-4 w-4" />
            </div>
          </div>
        </header>

        {/* MAIN CONTENT (Nơi chứa ruột của từng trang) */}
        <main className="flex-1 overflow-auto bg-white p-6">
          <div className="mx-auto max-w-4xl h-full">
             {children} {/* Các Component con sẽ được nhét vào đây */}
          </div>
        </main>
      </div>
    </div>
  );
};