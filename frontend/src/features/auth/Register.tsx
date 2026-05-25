// src/features/auth/Register.tsx
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuthStore } from "../../store/useAuthStore";
import { authService } from "../../services/authService";
import { Button } from "../../component/common/Button/Button";
import { Input } from "../../component/common/Input/Input";
import { Zap } from "lucide-react";

export function Register() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    
    try {
      const data = await authService.register({ username, email, password });
      login(data.token, data.user);
      navigate('/');
    } catch (err: any) {
      setError(err.message || "Có lỗi xảy ra khi đăng ký");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-black relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-[120px]" />

      <form 
        onSubmit={handleRegister} 
        className="relative z-10 w-full max-w-md rounded-2xl border border-black/10 dark:border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-xl"
      >
        <div className="flex justify-center mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-black">
            <Zap className="h-7 w-7 fill-current" />
          </div>
        </div>
        <h2 className="mb-2 text-center text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">Tạo Tài Khoản</h2>
        <p className="mb-8 text-center text-sm text-zinc-600 dark:text-zinc-500 dark:text-gray-400">Tham gia sử dụng hệ thống RAG</p>
        
        {error && <p className="mb-6 text-center text-sm font-medium text-red-400 bg-red-400/10 py-2 rounded-lg">{error}</p>}
        
        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-300">Tên người dùng</label>
            <Input 
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
              className="bg-black/50 border-black/10 dark:border-white/10 text-zinc-900 dark:text-white focus:border-blue-500/50 focus:ring-blue-500/20"
              placeholder="Nhập tên của bạn"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-300">Email</label>
            <Input 
              type="email"
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              className="bg-black/50 border-black/10 dark:border-white/10 text-zinc-900 dark:text-white focus:border-blue-500/50 focus:ring-blue-500/20"
              placeholder="name@example.com"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-300">Mật khẩu</label>
            <Input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              className="bg-black/50 border-black/10 dark:border-white/10 text-zinc-900 dark:text-white focus:border-blue-500/50 focus:ring-blue-500/20"
              placeholder="••••••••"
              required
            />
          </div>
          <Button 
            type="submit" 
            variant="primary" 
            className="w-full mt-2 py-6 text-base font-semibold bg-white text-black hover:bg-gray-200 transition-all rounded-xl" 
            isLoading={isLoading}
          >
            Đăng Ký
          </Button>

          <p className="text-center text-sm text-zinc-600 dark:text-zinc-500 dark:text-gray-400 mt-6">
            Đã có tài khoản?{' '}
            <Link to="/login" className="text-blue-400 hover:text-blue-300 font-medium transition-colors">
              Đăng nhập ngay
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}
