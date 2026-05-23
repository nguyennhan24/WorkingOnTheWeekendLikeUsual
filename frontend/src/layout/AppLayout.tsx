import React, { useState } from "react";
import {
  Zap,
  LayoutDashboard,
  MessageSquare,
  FileText,
  Image as ImageIcon,
  Mic,
  Users,
  Settings,
  History,
  Search,
  Bell,
  Info,
  Menu,
  ChevronDown,
  ChevronRight,
  UserStar,
} from "lucide-react";
import { clsx } from "clsx";
import { Outlet, useNavigate } from "react-router-dom";
import { ChatSession } from "@/features/chat/chatdashboard";
import ProfileModal from "../component/common/ProfileModal/ProfileModal";

interface AppLayoutProps {
  children?: React.ReactNode;
  sessions?: ChatSession[];
  onNewChat?: () => void;
  onDeleteChat?: (id: string) => void;
}

export const AppLayout = ({
  children,
  sessions,
  onNewChat,
}: AppLayoutProps) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false); // Đã chèn State quản lý Modal

  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getInitials = (name?: string) => {
    if (!name) return "U";
    return name.substring(0, 2).toUpperCase();
  };

  const isAdmin = user?.role === "admin";

  return (
    // Nền tổng đổi thành Đen tuyền (bg-black)
    <div className="flex h-screen w-full overflow-hidden bg-black font-sans text-white">
      {/* ================= SIDEBAR ================= */}
      <aside
        className={clsx(
          "flex h-full flex-col bg-black transition-all duration-300 ease-in-out border-r border-white/10",
          isSidebarOpen ? "w-[280px]" : "w-0 overflow-hidden opacity-0",
        )}
      >
        <div className="flex h-24 items-center justify-center border-b border-white/10 shrink-0">
          <div
            onClick={() => navigate("/")} // Quay về trang Dashboard
            className="flex items-center gap-2 text-2xl font-bold tracking-wide text-white cursor-pointer hover:opacity-80 transition-opacity"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white text-black">
              <Zap className="h-5 w-5 fill-current" />
            </div>
            Life is Good
          </div>
        </div>
        <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1 custom-scrollbar">
          {/* Nút Active đổi thành Xám than (bg-zinc-900) */}
          <button className="flex w-full items-center gap-3 rounded-xl  px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors mb-4 border border-white/5">
            <LayoutDashboard className="h-5 w-5" /> Main Dashboard
          </button>

          <div className="pt-2 pb-1 px-4 text-xs font-bold tracking-wider text-gray-500">
            AI TOOLS
          </div>

          <button
            onClick={onNewChat}
            className="flex w-full items-center gap-3 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-medium text-gray-400 hover:bg-white/5 hover:text-white transition-colors"
          >
            <MessageSquare className="h-5 w-5" /> AI Assistant
          </button>
          {/* PHẦN MỚI: Danh sách lịch sử chat ở Sidebar (Đã Redesign) */}
          <div className="mt-4 flex flex-col gap-1">
            {/* Header của danh sách */}
            <div className="px-4 py-2 flex items-center justify-between">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                Recent Chats
              </span>
            </div>

            {/* Khu vực chứa các item có thanh cuộn */}
            <div className="flex flex-col space-y-0.5 max-h-[35vh] overflow-y-auto px-2 scrollbar-custom">
              {sessions?.length === 0 ? (
                <div className="px-3 py-2 text-xs text-zinc-600 italic">
                  No recent chats
                </div>
              ) : (
                sessions?.map((session) => (
                  <div
                    key={session.id}
                    onClick={() => navigate(`/chat?id=${session.id}`)}
                    className="group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-900/80 hover:text-zinc-100 transition-all duration-200 text-left overflow-hidden cursor-pointer"
                  >
                    {/* Indicator Line: Vạch kẻ dọc hiện ra mượt mà bên trái khi hover */}
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0 w-1 bg-blue-500 rounded-r-full opacity-0 group-hover:h-3/5 group-hover:opacity-100 transition-all duration-300 ease-out" />

                    {/* Icon Chat: Thay thế dấu chấm bằng icon tinh tế hơn */}
                    <MessageSquare className="h-4 w-4 shrink-0 text-zinc-600 group-hover:text-blue-500 transition-colors duration-300" />

                    {/* Nội dung text với hiệu ứng cắt chữ (truncate) */}
                    <div className="flex flex-col flex-1 overflow-hidden">
                      <span className="truncate font-medium">
                        {session.title}
                      </span>
                    </div>

                    {/* Nút Xóa (Trash) */}
                    {onDeleteChat && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSessionToDelete(session);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-all"
                        title="Xóa đoạn chat này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="my-4 border-t border-white/10" />

          {/* ĐÃ CHÈN NÚT KNOWLEDGE BASE VÀO ĐÂY */}
          <button
            onClick={() => navigate("/documents")}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-400 hover:bg-white/5 hover:text-white transition-colors"
          >
            <FileText className="h-5 w-5" /> Knowledge Base
          </button>

          <button className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-400 hover:bg-white/5 hover:text-white transition-colors">
            <Users className="h-5 w-5" /> Users List
          </button>
          <button className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-400 hover:bg-white/5 hover:text-white transition-colors">
            <History className="h-5 w-5" /> History
          </button>
          <button
            onClick={() => navigate("/admin")}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-400 hover:bg-white/5 hover:text-white transition-colors"
          >
            <Settings className="h-5 w-5" /> Admin Panel
          </button>

          <div className="pt-2">
            <button
              onClick={() => setIsSettingsOpen(!isSettingsOpen)}
              className={clsx(
                "flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-colors hover:bg-white/5",
                isSettingsOpen ? "text-white bg-white/5" : "text-gray-400",
              )}
            >
              <div className="flex items-center gap-3">
                <Settings className="h-5 w-5" /> System Settings
              </div>
              {isSettingsOpen ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </button>

            {isSettingsOpen && (
              <div className="mt-1 flex flex-col gap-1 pl-11 pr-4 animate-in slide-in-from-top-2 duration-200">
                <button
                  onClick={() => setIsProfileOpen(true)} // Đã chèn sự kiện onClick mở Modal
                  className="flex w-full items-center justify-start rounded-lg py-2.5 text-sm font-medium text-gray-500 hover:text-white transition-colors"
                >
                  Profile Settings
                </button>
                <button
                  onClick={() => navigate("/subscription")} // THÊM DÒNG NÀY
                  className="flex w-full items-center justify-start rounded-lg py-2.5 text-sm font-medium text-gray-500 hover:text-white transition-colors"
                >
                  Subscription Plan
                </button>
                <button className="flex w-full items-center justify-start rounded-lg py-2.5 text-sm font-medium text-gray-500 hover:text-white transition-colors">
                  Authentication
                </button>
              </div>
            )}
          </div>
          <button
            onClick={() => navigate("/founders")}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-400 hover:bg-white/5 hover:text-white transition-colors"
          >
            <UserStar className="h-5 w-5" /> Founder
          </button>
        </div>
      </aside>

      {/* ================= HEADER & MAIN CONTENT ================= */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-24 items-center justify-between px-6 lg:px-10 shrink-0 relative">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="mr-2 hover:text-white"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span>Pages</span>
              <span>/</span>
              <span>AI Assistant</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Main Dashboard
            </h1>
          </div>

          {/* Thanh công cụ đổi thành Xám than (bg-zinc-900) */}
          <div className="flex items-center gap-4 rounded-full bg-zinc-900 p-2 pr-3 shadow-md border border-white/5">
            <button className="p-2 text-gray-400 hover:text-white transition-colors">
              <Moon className="h-5 w-5" />
            </button>
            {/* Avatar đổi thành Xám trung tính (bg-zinc-800) */}
            <div className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-zinc-800 text-sm font-bold text-white border border-white/10 hover:bg-white/10 transition-colors">
              AP
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6 lg:p-10">
          <div className="mx-auto max-w-7xl h-full">
            {children || <Outlet />}
          </div>
        </main>
      </div>

      {/* Đã chèn ProfileModal ở dưới cùng của Layout */}
      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />
    </div>
  );
};
