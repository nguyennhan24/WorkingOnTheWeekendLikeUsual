import React, { useState, useEffect } from 'react';
import { X, User, Brain, Database, Trash2, Download, Save } from 'lucide-react';
import { Toast } from '../../component/common/Toast/Toast';
import { useAuthStore } from '../../store/useAuthStore';

import apiClient from '../../services/apiClient';
import { chatService } from '../../services/chatService';

export default function SettingsModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { user, updateUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState('account');
  const [toastConfig, setToastConfig] = useState<{open: boolean, title: string, variant: "success"|"error"|"info"}>({open: false, title: "", variant: "info"});
  
  const [displayName, setDisplayName] = useState(user?.display_name || user?.name || '');
  const [theme, setTheme] = useState(user?.theme || localStorage.getItem('ui_theme') || 'dark');
  const [customInstructions, setCustomInstructions] = useState(localStorage.getItem('custom_instructions') || '');
  const [aiTone, setAiTone] = useState(localStorage.getItem('ai_tone') || 'balanced');

  useEffect(() => {
    if (isOpen) {
      setDisplayName(user?.display_name || user?.name || '');
      setTheme(user?.theme || localStorage.getItem('ui_theme') || 'dark');
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleSaveAccount = async () => {
    try {
      const res = await apiClient.put('/users/me/profile', {
        display_name: displayName,
        theme: theme
      });
      if (res && res.user) {
        updateUser(res.user);
      }
      localStorage.setItem('ui_theme', theme);
      if (theme === 'dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      
      setToastConfig({ open: true, title: 'Đã lưu cài đặt tài khoản & giao diện!', variant: 'success' });
    } catch (err) {
      setToastConfig({ open: true, title: 'Lỗi khi lưu cài đặt!', variant: 'error' });
    }
  };

  const handleSaveAI = () => {
    localStorage.setItem('custom_instructions', customInstructions);
    localStorage.setItem('ai_tone', aiTone);
    setToastConfig({ open: true, title: 'Đã lưu cấu hình cá nhân hóa AI!', variant: 'success' });
  };

  const handleClearHistory = async () => {
    if (window.confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử chat? Hành động này không thể hoàn tác.")) {
      try {
        const threads = await chatService.fetchThreads();
        await Promise.all(threads.map(t => chatService.deleteChatSession(t.id)));
        setToastConfig({ open: true, title: 'Đã xóa toàn bộ lịch sử chat thành công!', variant: 'success' });
        setTimeout(() => window.location.reload(), 1500);
      } catch (err) {
        setToastConfig({ open: true, title: 'Lỗi khi xóa lịch sử!', variant: 'error' });
      }
    }
  };

  const handleExport = async () => {
    try {
      setToastConfig({ open: true, title: 'Đang chuẩn bị file tải xuống...', variant: 'info' });
      const threads = await chatService.fetchThreads();
      let content = `# Lịch sử Chat AI - ${user?.display_name || user?.name}\n\n`;
      
      for (const t of threads) {
        content += `## Cuộc trò chuyện: ${t.title} (${new Date(t.timestamp).toLocaleString()})\n\n`;
        const history = await chatService.fetchChatHistory(t.id);
        for (const msg of history) {
          content += `**${msg.role === 'user' ? (user?.display_name || 'Bạn') : 'AI'}:**\n${msg.content}\n\n`;
        }
        content += `---\n\n`;
      }
      
      const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Lich_Su_Chat_${new Date().getTime()}.md`;
      a.click();
      URL.revokeObjectURL(url);
      setToastConfig({ open: true, title: 'Đã tải xuống file (.md) thành công!', variant: 'success' });
    } catch (err) {
      setToastConfig({ open: true, title: 'Lỗi khi xuất lịch sử!', variant: 'error' });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-white dark:bg-[#0a0a0a] border border-black/10 dark:border-white/10 rounded-2xl shadow-2xl flex overflow-hidden h-[600px] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Sidebar Tabs */}
        <div className="w-64 bg-zinc-100 dark:bg-[#111] border-r border-black/5 dark:border-white/5 flex flex-col p-4">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white mb-6 px-2">Cài đặt</h2>
          
          <nav className="flex flex-col space-y-1 flex-1">
            <button onClick={() => setActiveTab('account')} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'account' ? 'bg-blue-500/10 text-blue-400' : 'text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-900 dark:text-white'}`}>
              <User className="w-4 h-4" /> Tài khoản & Giao diện
            </button>
            <button onClick={() => setActiveTab('ai')} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'ai' ? 'bg-purple-500/10 text-purple-400' : 'text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-900 dark:text-white'}`}>
              <Brain className="w-4 h-4" /> Cá nhân hóa AI
            </button>
            <button onClick={() => setActiveTab('data')} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'data' ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-900 dark:text-white'}`}>
              <Database className="w-4 h-4" /> Quản lý Dữ liệu
            </button>
          </nav>
          
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col bg-white dark:bg-[#0a0a0a] relative">
          <button onClick={onClose} className="absolute top-4 right-4 p-2 text-zinc-600 dark:text-zinc-500 hover:text-zinc-900 dark:text-white rounded-md hover:bg-black/5 dark:hover:bg-white/5 transition-colors z-10">
            <X className="w-5 h-5" />
          </button>
          
          <div className="flex-1 overflow-y-auto p-8 scrollbar-custom">
            
            {activeTab === 'account' && (
              <div className="space-y-8 animate-in fade-in">
                <div>
                  <h3 className="text-xl font-semibold text-zinc-900 dark:text-white">Tài khoản & Giao diện</h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 mt-1">Quản lý thông tin hiển thị và chủ đề màn hình.</p>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-300 mb-1.5">Tên hiển thị</label>
                    <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)} className="w-full bg-zinc-100 dark:bg-[#111] border border-black/10 dark:border-white/10 text-zinc-900 dark:text-white rounded-lg px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm" placeholder="Ví dụ: Nguyễn Văn A" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-300 mb-1.5">Email</label>
                    <input type="text" value={user?.email || ''} disabled className="w-full bg-zinc-100 dark:bg-[#111] border border-black/10 dark:border-white/10 text-zinc-600 dark:text-zinc-500 rounded-lg px-4 py-2.5 opacity-50 cursor-not-allowed text-sm" />
                  </div>
                  

                  
                  <div className="pt-6">
                    <button onClick={handleSaveAccount} className="px-5 py-2 bg-white text-black rounded-lg text-sm font-medium hover:bg-zinc-200 transition-colors flex items-center gap-2">
                      <Save className="w-4 h-4" /> Lưu thay đổi
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="space-y-8 animate-in fade-in">
                <div>
                  <h3 className="text-xl font-semibold text-zinc-900 dark:text-white">Cá nhân hóa AI</h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 mt-1">Điều chỉnh cách AI trả lời và tương tác với bạn.</p>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-zinc-300 mb-1.5">Custom Instructions (Chỉ thị tùy chỉnh)</label>
                    <p className="text-xs text-zinc-600 dark:text-zinc-500 mb-2">Đoạn text này sẽ được dính kèm vào mỗi tin nhắn để ra lệnh cho AI hoạt động theo ý bạn.</p>
                    <textarea 
                      value={customInstructions} 
                      onChange={e => setCustomInstructions(e.target.value)} 
                      rows={4}
                      className="w-full bg-zinc-100 dark:bg-[#111] border border-black/10 dark:border-white/10 text-zinc-900 dark:text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-1 focus:ring-purple-500 text-sm resize-none" 
                      placeholder="Ví dụ: Luôn trả lời bằng tiếng Việt, giải thích chi tiết cặn kẽ và xưng 'mình'." 
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-zinc-300 mb-3">Tone & Style (Phong cách)</label>
                    <div className="grid grid-cols-3 gap-3">
                      {['Ngắn gọn', 'Cân bằng (Balanced)', 'Chi tiết (Expert)'].map((t) => {
                        const val = t.split(' ')[0].toLowerCase();
                        return (
                          <button key={val} onClick={() => setAiTone(val)} className={`py-2 px-3 border rounded-lg text-xs font-medium transition-all ${aiTone === val ? 'border-purple-500 bg-purple-500/10 text-purple-400' : 'border-black/10 dark:border-white/10 text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 hover:border-white/30'}`}>
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-black/5 dark:border-white/5">
                    <button onClick={handleSaveAI} className="px-5 py-2 bg-white text-black rounded-lg text-sm font-medium hover:bg-zinc-200 transition-colors flex items-center gap-2">
                      <Save className="w-4 h-4" /> Lưu cấu hình AI
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'data' && (
              <div className="space-y-8 animate-in fade-in">
                <div>
                  <h3 className="text-xl font-semibold text-zinc-900 dark:text-white">Quản lý Dữ liệu</h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 mt-1">Lưu trữ hoặc xóa bỏ dữ liệu hội thoại của bạn.</p>
                </div>
                
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-black/10 dark:border-white/10 bg-zinc-100 dark:bg-[#111] flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-zinc-900 dark:text-white mb-1">Export Data</h3>
                      <p className="text-xs text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 mb-3">Tải toàn bộ lịch sử chat dưới dạng file Markdown (.md) dễ đọc.</p>
                      <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-3 py-2 bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 hover:text-blue-400 rounded-lg text-sm font-medium transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        Export Markdown
                      </button>
                    </div>
                  </div>
                  
                  <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/5 flex items-center justify-between mt-6">
                    <div>
                      <h4 className="text-sm font-medium text-red-400">Xóa vĩnh viễn lịch sử</h4>
                      <p className="text-xs text-red-400/70 mt-1">Hành động này không thể hoàn tác.</p>
                    </div>
                    <button onClick={handleClearHistory} className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg text-sm font-medium transition-colors">
                      <Trash2 className="w-4 h-4" /> Clear All History
                    </button>
                  </div>
                </div>
              </div>
            )}
            
          </div>
        </div>
      </div>
      <Toast 
        open={toastConfig.open} 
        onOpenChange={(open) => setToastConfig(prev => ({...prev, open}))} 
        variant={toastConfig.variant}
        title={toastConfig.title}
      />
    </div>
  );
}
