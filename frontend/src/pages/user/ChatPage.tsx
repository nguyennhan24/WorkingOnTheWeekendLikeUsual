// src/pages/user/ChatPage.tsx
import { useRef } from "react";
import { AppLayout } from "../../layout/AppLayout";
import { Button } from "../../component/common/Button/Button";
import { ProgressBar } from "../../component/common/ProgressBar/ProgressBar";
import { Sparkles } from "lucide-react";
import { useUploadDocument } from "../../hooks/useDocumentMutations"; 

export function ChatPage() {
  const { mutate: uploadDoc, isPending } = useUploadDocument();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    uploadDoc(file, {
      onSuccess: () => {
        alert("Tải lên thành công! File đã được đưa vào hệ thống Vector ngầm.");
        if (fileInputRef.current) fileInputRef.current.value = ''; 
      },
      onError: (err) => {
        alert("Lỗi tải file: " + err.message);
      }
    });
  };

  return (
    <AppLayout>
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
          
          <Button 
            variant="primary" 
            size="lg" 
            className="w-full rounded-full"
            isLoading={isPending}
            onClick={() => fileInputRef.current?.click()} 
          >
            {isPending ? "Đang đẩy file lên Server..." : "Tải tài liệu mới lên"}
          </Button>

          <input 
            type="file" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileChange}
            accept=".pdf,.docx,.txt"
          />
          
          <div className="space-y-1 text-left">
            <span className="text-xs font-medium text-slate-500">Dung lượng bộ nhớ Vector</span>
            <ProgressBar value={25} label="25%" />
          </div>
        </div>

      </div>
    </AppLayout>
  );
}