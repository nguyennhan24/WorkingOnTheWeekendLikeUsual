// src/store/useAuthStore.ts
import { create } from 'zustand';

// 1. Định nghĩa khuôn mẫu (Types) cho User và Store
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user'; // Phân quyền
  display_name?: string;
  theme?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (user: User) => void;
}

// 2. Tạo Đám mây trạng thái
export const useAuthStore = create<AuthState>((set) => ({
  // --- TRẠNG THÁI MẶC ĐỊNH (Khi mới vào web) ---
  // Khôi phục token từ localStorage nếu người dùng đã đăng nhập trước đó rồi F5 lại
  token: localStorage.getItem('access_token'),
  user: localStorage.getItem('user_info') ? JSON.parse(localStorage.getItem('user_info') as string) : null,
  isAuthenticated: !!localStorage.getItem('access_token'),

  // --- CÁC HÀNH ĐỘNG (Actions) ---
  login: (token: string, user: User) => {
    // 1. Lưu vào trình duyệt để F5 không bị mất
    localStorage.setItem('access_token', token);
    localStorage.setItem('user_info', JSON.stringify(user));
    
    // 2. Cập nhật lên Đám mây Zustand để báo cho toàn bộ UI thay đổi
    set({ token, user, isAuthenticated: true });
  },

  logout: () => {
    // 1. Xóa khỏi trình duyệt
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_info');
    
    // 2. Xóa khỏi Đám mây
    set({ token: null, user: null, isAuthenticated: false });
  },

  updateUser: (user: User) => {
    localStorage.setItem('user_info', JSON.stringify(user));
    set({ user });
  },
}));