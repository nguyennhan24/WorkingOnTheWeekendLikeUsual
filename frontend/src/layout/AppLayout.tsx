import React, { useState, useEffect } from "react";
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
  LogOut,
  User as UserIcon,
  Trash2
} from "lucide-react";
import { clsx } from "clsx";
import { Outlet, useNavigate } from 'react-router-dom';
import { ChatSession } from "@/features/chat/chatdashboard";
import { useAuthStore } from "../store/useAuthStore";
import SettingsModal from '../features/auth/SettingsModal';

interface AppLayoutProps {
  children?: React.ReactNode;
  sessions?: ChatSession[];
  onNewChat?: () => void;
  onDeleteChat?: (id: string) => void;
}

export const AppLayout = ({ children, sessions, onNewChat, onDeleteChat }: AppLayoutProps) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<ChatSession | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  const navigate = useNavigate();
  const user = useAuthStore(state => state.user);
  const logout = useAuthStore(state => state.logout);

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getInitials = (name?: string) => {
    if (!name) return "U";
    return name.substring(0, 2).toUpperCase();
  };

  const isAdmin = user?.role === 'admin';

  return (
    // Nền tổng đổi thành Đen tuyền (bg-black)
    <div className="flex h-screen w-full overflow-hidden bg-black font-sans text-zinc-900 dark:text-white">
      
      {/* ================= SIDEBAR ================= */}
      <aside
        className={clsx(
          "flex h-full flex-col bg-black transition-all duration-300 ease-in-out border-r border-black/10 dark:border-white/10",
          isSidebarOpen ? "w-[280px]" : "w-0 overflow-hidden opacity-0"
        )}
      >
        <div className="flex h-24 items-center justify-center border-b border-black/10 dark:border-white/10 shrink-0">
          <div 
            onClick={() => navigate('/')} // Quay về trang Dashboard
            className="flex items-center gap-2 text-2xl font-bold tracking-wide text-zinc-900 dark:text-white cursor-pointer hover:opacity-80 transition-opacity"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white text-black">
              <Zap className="h-5 w-5 fill-current" />
            </div>
            Life is Good
          </div>
        </div>
        <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1 custom-scrollbar">
          
          {/* Nút Active đổi thành Xám than (bg-zinc-100 dark:bg-zinc-900) */}
          <button onClick={() => navigate('/')} className="flex w-full items-center gap-3 rounded-xl  px-4 py-3 text-sm font-semibold text-zinc-900 dark:text-white shadow-sm transition-colors mb-4 border border-black/5 dark:border-white/5">
            <LayoutDashboard className="h-5 w-5" /> Main Dashboard
          </button>
          
          <div className="pt-2 pb-1 px-4 text-xs font-bold tracking-wider text-gray-500">AI TOOLS</div>
          
          <button onClick={onNewChat} className="flex w-full items-center gap-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 px-4 py-3 text-sm font-medium text-zinc-600 dark:text-zinc-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-900 dark:text-white transition-colors">
            <MessageSquare className="h-5 w-5" /> AI Assistant
          </button>
          
          {/* PHẦN MỚI: Danh sách lịch sử chat ở Sidebar (Đã Redesign) */}
          <div className="mt-4 flex flex-col gap-1">
            {/* Header của danh sách */}
            <div className="px-4 py-2 flex items-center justify-between">
              <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-500 uppercase tracking-widest">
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
                    className="group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:bg-zinc-900/80 hover:text-zinc-100 transition-all duration-200 text-left overflow-hidden cursor-pointer"
                  >
                    {/* Indicator Line: Vạch kẻ dọc hiện ra mượt mà bên trái khi hover */}
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0 w-1 bg-blue-500 rounded-r-full opacity-0 group-hover:h-3/5 group-hover:opacity-100 transition-all duration-300 ease-out" />
                    
                    {/* Icon Chat: Thay thế dấu chấm bằng icon tinh tế hơn */}
                    <MessageSquare className="h-4 w-4 shrink-0 text-zinc-600 group-hover:text-blue-500 transition-colors duration-300" />
                    
                    {/* Nội dung text với hiệu ứng cắt chữ (truncate) */}
                    <div className="flex flex-col flex-1 overflow-hidden">
                      <span className="truncate font-medium">{session.title}</span>
                    </div>
                    
                    {/* Nút Xóa (Trash) */}
                    {onDeleteChat && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSessionToDelete(session);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-600 dark:text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-all"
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
          <div className="my-4 border-t border-black/10 dark:border-white/10" />

          {isAdmin && (
            <>
              <button 
                onClick={() => navigate('/admin/users')}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-zinc-600 dark:text-zinc-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-900 dark:text-white transition-colors"
              >
                <Users className="h-5 w-5" /> Users List
              </button>
              <button onClick={() => navigate('/')} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-zinc-600 dark:text-zinc-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-900 dark:text-white transition-colors">
                <History className="h-5 w-5" /> History
              </button>
              <button 
                onClick={() => navigate('/admin')}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-zinc-600 dark:text-zinc-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-900 dark:text-white transition-colors"
              >
                <Settings className="h-5 w-5" /> Admin Panel
              </button>
              <button onClick={() => navigate('/founders')} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-zinc-600 dark:text-zinc-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-900 dark:text-white transition-colors">
                <UserStar className="h-5 w-5" /> Founder
              </button>
            </>
          )}

        </div>
      </aside>

      {/* ================= HEADER & MAIN CONTENT ================= */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-24 items-center justify-between px-6 lg:px-10 shrink-0 relative">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-500 dark:text-gray-400">
               <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="mr-2 hover:text-zinc-900 dark:text-white">
                  <Menu className="h-5 w-5" />
               </button>
               <span>Pages</span>
               <span>/</span>
               <span>AI Assistant</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">Main Dashboard</h1>
          </div>
          
          {/* Thanh công cụ đổi thành Xám than (bg-zinc-100 dark:bg-zinc-900) */}
          <div className="flex items-center gap-4 rounded-full bg-zinc-100 dark:bg-zinc-900 p-2 pr-3 shadow-md border border-black/5 dark:border-white/5">
            {/* Đã gỡ bỏ nút đổi Theme theo yêu cầu */}
            {/* Avatar Container */}
            <div className="relative">
              <div 
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-800 text-sm font-bold text-zinc-900 dark:text-white border border-black/10 dark:border-white/10 hover:bg-black/10 dark:hover:bg-white/10 transition-colors select-none"
              >
                {getInitials(user?.display_name || user?.name)}
              </div>

              {/* Dropdown Menu */}
              {isProfileMenuOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-40"
                    onClick={() => setIsProfileMenuOpen(false)}
                  ></div>
                  <div className="absolute right-0 mt-3 w-56 rounded-xl border border-black/10 dark:border-white/10 bg-zinc-100 dark:bg-[#121212] shadow-2xl z-50 animate-in slide-in-from-top-2 duration-200">
                    <div className="px-4 py-3 border-b border-black/5 dark:border-white/5">
                      <p className="text-sm font-medium text-zinc-900 dark:text-white">{user?.display_name || user?.name || 'User'}</p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-500 dark:text-gray-400 truncate">{user?.email || 'N/A'}</p>
                    </div>
                    <div className="p-2 flex flex-col gap-1">
                      <button onClick={() => { setIsSettingsOpen(true); setIsProfileMenuOpen(false); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-600 dark:text-zinc-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-900 dark:text-white transition-colors text-left">
                        <UserIcon className="h-4 w-4" /> Profile Settings
                      </button>
                      <button onClick={() => { setIsSettingsOpen(true); setIsProfileMenuOpen(false); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-600 dark:text-zinc-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-900 dark:text-white transition-colors text-left">
                        <Settings className="h-4 w-4" /> System Settings
                      </button>
                      <button 
                        onClick={() => {
                          navigate('/subscription');
                          setIsProfileMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-600 dark:text-zinc-500 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-900 dark:text-white transition-colors text-left"
                      >
                        <Zap className="h-4 w-4" /> Subscription Plan
                      </button>
                      <div className="my-1 border-t border-black/5 dark:border-white/5" />
                      <button 
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-400/10 transition-colors text-left font-medium"
                      >
                        <LogOut className="h-4 w-4" /> Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6 lg:p-10">
          <div className="mx-auto max-w-7xl h-full">
             {children || <Outlet />} 
          </div>
        </main>
      </div>

      {/* Modal Xác nhận Xóa Chat */}
      {sessionToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-100 dark:bg-[#121212] border border-black/10 dark:border-white/10 p-6 rounded-2xl shadow-2xl max-w-sm w-full mx-4 animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-2">Xác nhận xóa chat</h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-500 dark:text-gray-400 mb-6">
              Bạn có chắc chắn muốn xóa cuộc trò chuyện "<span className="text-zinc-900 dark:text-white font-medium">{sessionToDelete.title}</span>" không? Hành động này không thể hoàn tác.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setSessionToDelete(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-300 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={() => {
                  if (onDeleteChat) onDeleteChat(sessionToDelete.id);
                  setSessionToDelete(null);
                }}
                className="px-4 py-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-zinc-900 dark:text-white rounded-lg text-sm font-medium transition-colors"
              >
                Xóa ngay
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Settings Modal */}
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
};