// src/pages/admin/AdminPage.tsx
import { useState, useEffect } from "react";
import { useAuthStore } from "../../store/useAuthStore";
import { AppLayout } from "../../layout/AppLayout";
import { DocumentList } from "../../features/admin/component/DocumentList"; 
import { UploadZone } from "../../features/admin/component/UploadZone";
import { ChatSession } from "../../features/chat/chatdashboard";
import { chatService } from "../../services/chatService";
import apiClient from "../../services/apiClient";
import { 
  Database, Layers, Activity, Cpu, CheckCircle2, 
  FileText, BarChart3
} from "lucide-react";
import { clsx } from "clsx";

interface ModelUsage {
  id: string;
  name: string;
  provider: string;
  tokensUsed: number;
  status: string;
}

export function AdminPage() {
  const logout = useAuthStore((state) => state.logout);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [adminSessions, setAdminSessions] = useState<ChatSession[]>([]);
  
  const [activeTab, setActiveTab] = useState<'overview' | 'documents'>('overview');
  
  const [models, setModels] = useState<ModelUsage[]>([]);
  const [adminStats, setAdminStats] = useState({ total_vectors: 0, total_collections: 0, status: 'Đang kết nối...' });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      chatService.fetchThreads()
        .then((data: any) => setAdminSessions(data))
        .catch(err => console.error("Error fetching threads in admin:", err));
      
      fetchData();
    }
  }, [isAuthenticated, activeTab]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'overview') {
        const [usageData, statsData] = await Promise.all([
          apiClient.get('/admin/models/usage') as Promise<ModelUsage[]>,
          apiClient.get('/admin/stats') as Promise<{ total_vectors: number, total_collections: number, status: string }>
        ]);
        setModels(usageData);
        setAdminStats(statsData);
      }
    } catch (err) {
      console.error("Error fetching admin data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AppLayout sessions={adminSessions} onNewChat={() => {}}>
      <div className="max-w-6xl mx-auto space-y-8 py-10 px-4">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">Quản Trị Hệ Thống</h1>
            <p className="text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 mt-2">Giám sát tài nguyên, quản lý dữ liệu và theo dõi Token.</p>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="flex items-center gap-2 border-b border-black/10 dark:border-white/10 pb-4 overflow-x-auto custom-scrollbar">
          <button 
            onClick={() => setActiveTab('overview')}
            className={clsx(
              "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap",
              activeTab === 'overview' ? "bg-white text-black shadow-sm" : "text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:text-white hover:bg-black/5 dark:hover:bg-white/5"
            )}
          >
            <BarChart3 className="w-4 h-4" /> Tổng Quan
          </button>
          <button 
            onClick={() => setActiveTab('documents')}
            className={clsx(
              "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap",
              activeTab === 'documents' ? "bg-white text-black shadow-sm" : "text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:text-white hover:bg-black/5 dark:hover:bg-white/5"
            )}
          >
            <FileText className="w-4 h-4" /> Tài Liệu (Knowledge Base)
          </button>
        </div>

        {/* Tab Content */}
        <div className="mt-6">
          
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {/* Vector DB Status Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-zinc-100 dark:bg-zinc-900/50 backdrop-blur-md border border-black/10 dark:border-white/10 rounded-2xl p-6 shadow-xl hover:bg-zinc-200 dark:bg-zinc-800/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
                      <Database className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-600 dark:text-zinc-500 dark:text-zinc-400">Tổng Vectors</p>
                      <h3 className="text-2xl font-bold text-zinc-900 dark:text-white mt-1">{adminStats.total_vectors.toLocaleString()}</h3>
                    </div>
                  </div>
                </div>
                <div className="bg-zinc-100 dark:bg-zinc-900/50 backdrop-blur-md border border-black/10 dark:border-white/10 rounded-2xl p-6 shadow-xl hover:bg-zinc-200 dark:bg-zinc-800/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl">
                      <Layers className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-600 dark:text-zinc-500 dark:text-zinc-400">Collections</p>
                      <h3 className="text-2xl font-bold text-zinc-900 dark:text-white mt-1">{adminStats.total_collections.toLocaleString()}</h3>
                    </div>
                  </div>
                </div>
                <div className="bg-zinc-100 dark:bg-zinc-900/50 backdrop-blur-md border border-black/10 dark:border-white/10 rounded-2xl p-6 shadow-xl hover:bg-zinc-200 dark:bg-zinc-800/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
                      <Activity className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-600 dark:text-zinc-500 dark:text-zinc-400">Trạng Thái Qdrant</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="relative flex h-3 w-3">
                          {adminStats.status === 'Online' && (
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          )}
                          <span className={clsx(
                            "relative inline-flex rounded-full h-3 w-3",
                            adminStats.status === 'Online' ? "bg-emerald-500" : "bg-red-500"
                          )}></span>
                        </span>
                        <h3 className="text-xl font-bold text-zinc-900 dark:text-white">{adminStats.status}</h3>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Token & Models Table */}
              <div className="bg-zinc-100 dark:bg-zinc-900/50 backdrop-blur-md border border-black/10 dark:border-white/10 rounded-2xl overflow-hidden shadow-xl">
                <div className="p-6 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/5 rounded-lg border border-black/10 dark:border-white/10">
                      <Cpu className="w-5 h-5 text-zinc-900 dark:text-white" />
                    </div>
                    <h3 className="text-lg font-bold text-zinc-900 dark:text-white tracking-tight">Thống Kê Token Theo Models</h3>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-black/40 text-zinc-600 dark:text-zinc-500 dark:text-zinc-400">
                      <tr>
                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Tên Model</th>
                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Nhà Cung Cấp</th>
                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Token Đã Dùng</th>
                        <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Trạng Thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {isLoading ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-8 text-center text-zinc-600 dark:text-zinc-500 dark:text-zinc-400">Đang tải dữ liệu...</td>
                        </tr>
                      ) : models.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-8 text-center text-zinc-600 dark:text-zinc-500 dark:text-zinc-400">Chưa có dữ liệu thống kê.</td>
                        </tr>
                      ) : models.map((model) => (
                        <tr key={model.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors group">
                          <td className="px-6 py-4">
                            <span className="font-medium text-zinc-900 dark:text-white">{model.name}</span>
                          </td>
                          <td className="px-6 py-4 text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 capitalize">{model.provider}</td>
                          <td className="px-6 py-4 font-mono font-bold text-blue-400">{model.tokensUsed.toLocaleString()}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-emerald-400 bg-emerald-400/10 w-fit px-2.5 py-1 rounded-full border border-emerald-400/20">
                              <CheckCircle2 className="w-3.5 h-3.5" /> 
                              <span className="text-xs font-semibold uppercase">{model.status}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* DOCUMENTS TAB */}
          {activeTab === 'documents' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <UploadZone />
              <DocumentList />
            </div>
          )}
        </div>

      </div>
    </AppLayout>
  );
}