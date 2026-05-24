import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, MessageSquare, Clock, ChevronRight } from "lucide-react";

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
}

export default function ChatDashboard({ sessions, onNewChat }: ChatDashboardProps) {
  const navigate = useNavigate();

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-10">
      {/* Header & Action */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white font-mono">AI ASSISTANT</h1>
          <p className="text-gray-400 mt-2">Tiếp tục cuộc hội thoại hoặc bắt đầu ý tưởng mới.</p>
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
        <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-[0.2em] flex items-center gap-2 mb-2 shrink-0">
          <Clock className="h-4 w-4" /> Lịch sử gần đây
        </h2>
        
        {/* KHỐI NÀY ĐÃ ĐƯỢC THÊM GIỚI HẠN CHIỀU CAO VÀ THANH CUỘN */}
        <div className="flex flex-col gap-3 max-h-[55vh] overflow-y-auto pr-2 scrollbar-custom">
          {sessions.length === 0 ? (
            <div className="p-10 border border-dashed border-zinc-800 rounded-2xl text-center text-zinc-500">
              Chưa có cuộc hội thoại nào. Hãy bắt đầu ngay!
            </div>
          ) : (
            sessions.map((chat) => (
              <div 
                key={chat.id}
                onClick={() => navigate(`/chat?id=${chat.id}`)}
                className="group flex items-center justify-between p-4 bg-zinc-900/30 border border-white/5 rounded-2xl cursor-pointer hover:bg-zinc-800/50 transition-all border-l-4 border-l-transparent hover:border-l-white shrink-0"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-zinc-800 rounded-xl text-zinc-400 group-hover:text-white transition-colors">
                    <MessageSquare className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white group-hover:text-blue-400 transition-colors">{chat.title}</h3>
                    <p className="text-sm text-zinc-500 truncate max-w-[400px]">{chat.lastMessage}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-zinc-600 font-medium">{chat.timestamp}</span>
                  <ChevronRight className="h-5 w-5 text-zinc-700 group-hover:text-white" />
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
    </div>
  );
}