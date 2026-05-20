import { AppLayout } from "../../layout/AppLayout";
import { Sparkles } from "lucide-react";

export function ChatPage() {
  return (
    <AppLayout>
      <div className="flex h-full flex-col items-center justify-center space-y-6 text-center">
        
        <div className="rounded-full bg-blue-50 p-4">
          <Sparkles className="h-12 w-12 text-blue-600" />
        </div>
        
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">
          Xin chào, hôm nay tôi có thể giúp gì?
        </h2>
        
        <p className="max-w-md text-slate-500">
          Hãy chọn một cuộc trò chuyện ở thanh bên trái để tiếp tục, hoặc bắt đầu một cuộc trò chuyện mới.
        </p>

      </div>
    </AppLayout>
  );
}