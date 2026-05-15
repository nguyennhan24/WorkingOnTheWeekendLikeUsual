import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Database, 
  FileText, 
  Globe, 
  CheckCircle2, 
  CircleDashed, 
  Plus, 
  File, 
  X 
} from 'lucide-react';
import { chatService } from '../../services/chatService';

// 1. IMPORT COMPONENT KNOWLEDGE BASE CỦA BẠN VÀO ĐÂY
// (Lưu ý: Bạn hãy kiểm tra lại đường dẫn import cho đúng với thư mục thực tế nhé)
import KnowledgeBasePage from '../../page/admin/src/knowledgebase';

export type Role = 'user' | 'assistant';

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  hasTools?: boolean; 
}

interface AttachedFile {
  id: string;
  name: string;
  type: string;
}

export default function ChatWindow() {
  const navigate = useNavigate();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const location = useLocation();
  const sessionId = new URLSearchParams(location.search).get('id') || 'default';

  // State quản lý việc Bật/Tắt Modal thêm tài liệu
  const [isKBModalOpen, setIsKBModalOpen] = useState(false);

  // State quản lý tài liệu đã thêm (Mock data)
//   const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([
//     { id: '1', name: 'Document_Structure.pdf', type: 'pdf' }
//   ]);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    async function loadHistory() {
      try {
        const history = await chatService.fetchChatHistory(sessionId);
        const mappedHistory: Message[] = history.map((item) => ({
          id: item.id,
          role: item.role,
          content: item.content,
          timestamp: new Date(item.createdAt).getTime() || Date.now(),
        }));
        setMessages(mappedHistory);
      } catch (err) {
        console.error('Không thể tải lịch sử chat:', err);
      }
    }

    loadHistory();
  }, [sessionId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const newUserMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: inputValue.trim(),
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, newUserMsg]);
    setInputValue('');
    setIsLoading(true);

    try {
      const assistantResponse = await chatService.sendMessage(sessionId, newUserMsg.content);
      const assistantMsg: Message = {
        id: assistantResponse.id,
        role: 'assistant',
        content: assistantResponse.content,
        timestamp: new Date(assistantResponse.createdAt).getTime() || Date.now(),
        hasTools: assistantResponse.usedRag === true,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (error) {
      console.error('Lỗi khi gửi câu hỏi:', error);
      const errorMsg: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Có lỗi khi gửi yêu cầu. Vui lòng thử lại.',
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

//   const removeFile = (id: string) => {
//     setAttachedFiles(prev => prev.filter(f => f.id !== id));
//   };

  return (
    <div className="flex flex-col h-full max-h-[85vh] w-full max-w-4xl mx-auto bg-[#0a0a0a] text-zinc-100 rounded-2xl border border-white/10 shadow-2xl relative overflow-hidden mt-6">
      
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#0a0a0a] shrink-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')} className="text-zinc-500 hover:text-white transition-colors">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
             <h2 className="font-semibold text-sm">AI Knowledge Assistant</h2>
             {/* {attachedFiles.length > 0 && (
               <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full font-mono">
                 {attachedFiles.length} docs active
               </span>
             )} */}
          </div>
        </div>
        <div className="text-xs text-emerald-500 flex items-center gap-1.5 font-mono">
          <CheckCircle2 className="h-3.5 w-3.5" />
          RAG Engine Ready
        </div>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-6 space-y-8 group scrollbar-custom">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-600 text-sm space-y-4">
            <Database className="h-12 w-12 opacity-20" />
            <p>Hệ thống đã sẵn sàng. Hãy đặt câu hỏi về tài liệu của bạn.</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            
            return (
              // THAY ĐỔI 1: Bọc mỗi tin nhắn bằng div flex w-full
              // Nếu là User thì đẩy sang phải (justify-end), AI thì sang trái (justify-start)
              <div 
                key={msg.id} 
                className={`flex w-full animate-in fade-in duration-500 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {/* Khối chứa nội dung tin nhắn, giới hạn chiều rộng tối đa 85% để không bị full màn */}
                <div className={`flex flex-col space-y-2 max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
                  
                  {/* Tên người gửi */}
                  <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    {isUser ? 'You' : 'AI Assistant'}
                  </div>
                  
                  {/* Tool UI của AI (chỉ hiện bên trái) */}
                  {!isUser && msg.hasTools && (
                    <div className="my-2 space-y-1 bg-[#111] p-2 rounded-xl border border-white/5 w-full">
                       <div className="flex items-center gap-3 p-3 text-sm text-zinc-400">
                          <div className="p-1.5 bg-blue-500/10 text-blue-400 rounded-md"><Database className="h-4 w-4" /></div>
                          <span>Searching Knowledge Base...</span>
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 ml-auto" />
                       </div>
                    </div>
                  )}

                  {/* Nội dung Text */}
                  {/* Nếu là User: Có viền màu bao quanh. Nếu là AI: Text phẳng */}
                  <div className={`text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser 
                      ? 'bg-zinc-800 text-white px-5 py-3 rounded-2xl rounded-tr-sm shadow-sm' 
                      : 'text-zinc-300'
                  }`}>
                    {msg.content}
                  </div>

                </div>
              </div>
            );
          })
        )}
        
        {/* Loading State của AI */}
        {isLoading && (
          <div className="flex w-full justify-start">
            <div className="flex flex-col space-y-2 items-start">
               <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">AI Assistant</div>
               <div className="flex items-center gap-2 text-zinc-500">
                 <CircleDashed className="h-4 w-4 animate-spin" />
                 <span className="text-sm animate-pulse">Đang truy xuất dữ liệu...</span>
               </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-[#0a0a0a] border-t border-white/5 shrink-0">
        
        {/* {attachedFiles.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3 px-2">
            {attachedFiles.map(file => (
              <div key={file.id} className="flex items-center gap-2 bg-zinc-900 border border-white/5 px-2 py-1 rounded-md text-[11px] text-zinc-400 group/file">
                <File className="h-3 w-3" />
                <span className="truncate max-w-[120px]">{file.name}</span>
                <button onClick={() => removeFile(file.id)} className="hover:text-red-400 transition-colors">
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )} */}

        <form onSubmit={handleSubmit} className="relative flex items-center gap-2">
          {/* THAY ĐỔI 2: Nút thêm tài liệu giờ đây sẽ kích hoạt State Modal */}
          <button 
            type="button"
            onClick={() => setIsKBModalOpen(true)}
            className="p-3 bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-400 hover:text-white rounded-xl transition-colors"
            title="Tải thêm tài liệu"
          >
            <Plus className="h-5 w-5" />
          </button>

          <div className="relative flex-1">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            //   placeholder={attachedFiles.length > 0 ? "Hỏi về tài liệu đã chọn..." : "Nhập tin nhắn..."}
              disabled={isLoading}
              className="w-full bg-[#111] border border-white/10 text-white rounded-xl pl-4 pr-12 py-3.5 focus:outline-none focus:ring-1 focus:ring-zinc-600 placeholder-zinc-600 text-sm"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 bg-white text-black hover:bg-zinc-300 rounded-md transition-colors disabled:opacity-30"
            >
              <ArrowLeft className="h-4 w-4 rotate-90" />
            </button>
          </div>
        </form>
      </div>

      <style>{`
        .scrollbar-custom::-webkit-scrollbar { width: 6px; }
        .scrollbar-custom::-webkit-scrollbar-track { background: transparent; }
        .scrollbar-custom::-webkit-scrollbar-thumb { background: transparent; border-radius: 10px; }
        .scrollbar-custom:hover::-webkit-scrollbar-thumb { background: #27272a; }
        .scrollbar-custom::-webkit-scrollbar-thumb:hover { background: #3f3f46; }
      `}</style>

      {/* THAY ĐỔI 3: Render Modal KnowledgeBasePage lên trên cùng khi State = true */}
      {isKBModalOpen && (
        <KnowledgeBasePage onClose={() => setIsKBModalOpen(false)} />
      )}

    </div>
  );
}