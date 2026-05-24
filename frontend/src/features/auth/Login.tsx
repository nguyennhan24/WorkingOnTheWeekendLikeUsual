// src/features/auth/Login.tsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/useAuthStore";
import { authService } from "../../services/authService";
import { Button } from "../../component/common/Button/Button";
import { Input } from "../../component/common/Input/Input";

export function Login() {
  // 1. Trạng thái giao diện
  const [email, setEmail] = useState("admin@example.com"); // Điền sẵn để test với account admin mặc định
  const [password, setPassword] = useState("admin123");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // 2. Kéo vũ khí từ Zustand và React Router ra
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  // 3. Xử lý khi bấm nút Đăng nhập
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); // Chặn hành vi tải lại trang của Form
    setIsLoading(true);
    setError("");
    
    try {
      const data = await authService.login({ email, password });
      login(data.token, data.user);
      navigate('/admin');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100">
      <form onSubmit={handleLogin} className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-lg">
        <h2 className="mb-6 text-center text-2xl font-bold text-slate-800">Hệ Thống RAG</h2>
        
        {error && <p className="mb-4 text-center text-sm font-medium text-red-500">{error}</p>}
        
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Email quản trị</label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Mật khẩu</label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button type="submit" variant="primary" className="w-full" isLoading={isLoading}>
            Đăng nhập
          </Button>
        </div>
      </form>
    </div>
  );
}