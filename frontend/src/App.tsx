import { AppLayout } from "./layout/AppLayout";
import { Button } from "./component/common/Button/Button";
import { ProgressBar } from "./component/common/ProgressBar/ProgressBar";
import { Sparkles } from "lucide-react";

export default function App() {
  return (
    // Dùng layout để bọc toàn bộ trang
    <AppLayout>
      
      {/* Đây là Nội dung (Children) nằm giữa màn hình */}
      <div className="flex h-full flex-col items-center justify-center space-y-6 text-center">
        
        <div className="rounded-full bg-blue-50 p-4">
          <Sparkles className="h-12 w-12 text-blue-600" />
        </div>
        
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
          Xin chào Minh, hôm nay tôi có thể giúp gì?
        </h2>
        
        <p className="max-w-md text-slate-500">
          Hãy tải lên một tài liệu PDF để bắt đầu RAG, hoặc chọn một tài liệu đã có ở thanh bên trái.
        </p>
        
        <div className="w-full max-w-sm space-y-4 pt-4">
          <Button variant="primary" size="lg" className="w-full rounded-full">
            Tải tài liệu mới lên
          </Button>
          
          <div className="space-y-1 text-left">
            <span className="text-xs font-medium text-slate-500">Dung lượng bộ nhớ Vector</span>
            <ProgressBar value={25} label="25%" />
          </div>
        </div>

      </div>

    </AppLayout>
  );
}