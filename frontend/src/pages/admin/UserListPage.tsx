// src/pages/admin/UserListPage.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "../../layout/AppLayout";
import { ChatSession } from "../../features/chat/chatdashboard";
import { chatService } from "../../services/chatService";
import { useAuthStore } from "../../store/useAuthStore";
import apiClient from "../../services/apiClient";
import { Users as UsersIcon, ArrowLeft, Trash2, AlertTriangle } from "lucide-react";
import { clsx } from "clsx";

interface UserRecord {
  id: string;
  email: string;
  username: string;
  role: string;
  tokens_used: number;
}

export function UserListPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const currentUser = useAuthStore((state) => state.user);
  const [adminSessions, setAdminSessions] = useState<ChatSession[]>([]);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<UserRecord | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      chatService.fetchThreads()
        .then((data: any) => setAdminSessions(data))
        .catch(err => console.error("Error fetching threads:", err));
      
      fetchUsers();
    }
  }, [isAuthenticated]);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await apiClient.get('/admin/users/') as { data: UserRecord[] };
      setUsers(res.data || []);
    } catch (err) {
      console.error("Error fetching users:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = async (user: UserRecord) => {
    setDeletingId(user.id);
    try {
      await apiClient.delete(`/admin/users/${user.id}`);
      setUsers(prev => prev.filter(u => u.id !== user.id));
    } catch (err: any) {
      console.error("Error deleting user:", err);
      alert(err?.response?.data?.detail || "Không thể xóa người dùng này.");
    } finally {
      setDeletingId(null);
      setConfirmDeleteUser(null);
    }
  };

  return (
    <AppLayout sessions={adminSessions} onNewChat={() => {}}>
      <div className="max-w-6xl mx-auto space-y-8 py-10 px-4">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">Quản Lý Người Dùng</h1>
            <p className="text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 mt-2">Xem danh sách tài khoản và mức tiêu thụ Token.</p>
          </div>
          <button 
            onClick={() => navigate('/admin')}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 text-zinc-900 dark:text-white rounded-lg transition-colors text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Admin Panel
          </button>
        </div>

        {/* User Table Content */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-zinc-100 dark:bg-zinc-900/50 backdrop-blur-md border border-black/10 dark:border-white/10 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-6 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/5 rounded-lg border border-black/10 dark:border-white/10">
                  <UsersIcon className="w-5 h-5 text-zinc-900 dark:text-white" />
                </div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white tracking-tight">Danh Sách Người Dùng</h3>
              </div>
              <span className="text-xs text-zinc-600 dark:text-zinc-500 font-mono">{users.length} người dùng</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-black/40 text-zinc-600 dark:text-zinc-500 dark:text-zinc-400">
                  <tr>
                    <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Tên Tài Khoản</th>
                    <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Email</th>
                    <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Phân Quyền</th>
                    <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider text-right">Tokens Đã Dùng</th>
                    <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider text-center">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {isLoading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-zinc-600 dark:text-zinc-500 dark:text-zinc-400">Đang tải danh sách...</td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-zinc-600 dark:text-zinc-500 dark:text-zinc-400">Chưa có người dùng nào.</td>
                    </tr>
                  ) : users.map((user) => (
                    <tr key={user.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors group">
                      <td className="px-6 py-4 font-medium text-zinc-900 dark:text-white">{user.username}</td>
                      <td className="px-6 py-4 text-zinc-600 dark:text-zinc-500 dark:text-zinc-400">{user.email}</td>
                      <td className="px-6 py-4">
                        <span className={clsx(
                          "px-2.5 py-1 text-xs font-semibold rounded-full border",
                          user.role === 'admin' 
                            ? "bg-purple-500/20 text-purple-400 border-purple-500/30" 
                            : "bg-zinc-500/20 text-zinc-300 border-zinc-500/30"
                        )}>
                          {user.role === 'admin' ? 'Admin' : 'User'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-emerald-400">
                        {user.tokens_used?.toLocaleString() || 0}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {currentUser?.id !== user.id ? (
                          <button
                            onClick={() => setConfirmDeleteUser(user)}
                            disabled={deletingId === user.id}
                            className={clsx(
                              "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                              deletingId === user.id
                                ? "bg-zinc-700 text-zinc-600 dark:text-zinc-500 cursor-not-allowed"
                                : "bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 hover:border-red-500/40"
                            )}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {deletingId === user.id ? "Đang xóa..." : "Xóa"}
                          </button>
                        ) : (
                          <span className="text-xs text-zinc-600 italic">Bạn</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-100 dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-500/10 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Xác nhận xóa</h3>
            </div>
            <p className="text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 text-sm mb-6">
              Bạn có chắc muốn xóa tài khoản <span className="text-zinc-900 dark:text-white font-semibold">{confirmDeleteUser.username}</span> ({confirmDeleteUser.email})?
              Hành động này không thể hoàn tác.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfirmDeleteUser(null)}
                className="px-4 py-2 bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 text-zinc-900 dark:text-white rounded-lg transition-colors text-sm font-medium"
              >
                Hủy
              </button>
              <button
                onClick={() => handleDeleteUser(confirmDeleteUser)}
                disabled={deletingId !== null}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-zinc-900 dark:text-white rounded-lg transition-colors text-sm font-medium disabled:opacity-50"
              >
                {deletingId ? "Đang xóa..." : "Xóa người dùng"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
