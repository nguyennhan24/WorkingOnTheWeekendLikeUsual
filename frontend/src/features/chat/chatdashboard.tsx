import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, MessageSquare, Clock, ChevronRight, Trash2 } from "lucide-react";

// Định nghĩa kiểu dữ liệu cho một mục trong lịch sử
export interface ChatSession {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: string;
}

interface ChatDashboardProps {
  sessions: ChatSession[];
  onNewChat: () => void;
  onDeleteChat?: (id: string) => void;
}

export default function ChatDashboard({ sessions, onNewChat, onDeleteChat }: ChatDashboardProps) {
  const navigate = useNavigate();
  const [sessionToDelete, setSessionToDelete] = React.useState<ChatSession | null>(null);

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-10">
      {/* Header & Action */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white font-mono">AI ASSISTANT</h1>
          <p className="text-zinc-600 dark:text-zinc-500 dark:text-gray-400 mt-2">Tiếp tục cuộc hội thoại hoặc bắt đầu ý tưởng mới.</p>
        </div>
        <button 
          onClick={onNewChat}
          className="flex items-center gap-2 bg-white text-black hover:bg-gray-200 px-6 py-3 rounded-full font-bold transition-all shadow-lg"
        >
          <PlusCircle className="h-5 w-5" />
          NÊU Ý TƯỞNG MỚI
        </button>
      </div>

{/* Danh sách lịch sử */}
      <div className="flex flex-col gap-3">
        <h2 className="text-xs font-bold text-zinc-600 dark:text-zinc-500 uppercase tracking-[0.2em] flex items-center gap-2 mb-2 shrink-0">
          <Clock className="h-4 w-4" /> Lịch sử gần đây
        </h2>
        
        {/* KHỐI NÀY ĐÃ ĐƯỢC THÊM GIỚI HẠN CHIỀU CAO VÀ THANH CUỘN */}
        <div className="flex flex-col gap-3 max-h-[55vh] overflow-y-auto pr-2 scrollbar-custom">
          {sessions.length === 0 ? (
            <div className="p-10 border border-dashed border-zinc-800 rounded-2xl text-center text-zinc-600 dark:text-zinc-500">
              Chưa có cuộc hội thoại nào. Hãy bắt đầu ngay!
            </div>
          ) : (
            sessions.map((chat) => (
              <div 
                key={chat.id}
                onClick={() => navigate(`/chat?id=${chat.id}`)}
                className="group flex items-center justify-between p-4 bg-zinc-100 dark:bg-zinc-900/30 border border-black/5 dark:border-white/5 rounded-2xl cursor-pointer hover:bg-zinc-200 dark:bg-zinc-800/50 transition-all border-l-4 border-l-transparent hover:border-l-white shrink-0"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-zinc-200 dark:bg-zinc-800 rounded-xl text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-900 dark:text-white transition-colors">
                    <MessageSquare className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-zinc-900 dark:text-white group-hover:text-blue-400 transition-colors">{chat.title}</h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-500 truncate max-w-[400px]">{chat.lastMessage}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-zinc-600 font-medium">{chat.timestamp}</span>
                  {onDeleteChat && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSessionToDelete(chat);
                      }}
                      className="p-1.5 text-zinc-600 dark:text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-all opacity-0 group-hover:opacity-100"
                      title="Xóa đoạn chat này"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                  <ChevronRight className="h-5 w-5 text-zinc-700 group-hover:text-zinc-900 dark:text-white" />
                </div>
              </div>
            ))
          )}
        </div>

        <style>{`
        .scrollbar-custom::-webkit-scrollbar { width: 6px; }
        .scrollbar-custom::-webkit-scrollbar-track { background: transparent; }
        .scrollbar-custom::-webkit-scrollbar-thumb { background: transparent; border-radius: 10px; }
        .scrollbar-custom:hover::-webkit-scrollbar-thumb { background: #27272a; }
        .scrollbar-custom::-webkit-scrollbar-thumb:hover { background: #3f3f46; }
      `}</style>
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
    </div>
  );
}