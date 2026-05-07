import { useState, useRef } from "react";
import { useUploadDocument } from "../../../hooks/useDocumentMutations";
import { Button } from "../../../component/common/Button/Button";
import { ProgressBar } from "../../../component/common/ProgressBar/ProgressBar";
import { Toast } from "../../../component/common/Toast/Toast";
import { UploadCloud, FileUp, FileType } from "lucide-react";

export function UploadZone() {
  // 1. KẾT NỐI VŨ KHÍ DATA
  const { mutate: uploadDoc, isPending: isUploading } = useUploadDocument();

  // 2. TRẠNG THÁI GIAO DIỆN
  const [isToastOpen, setIsToastOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 3. LOGIC XỬ LÝ
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Kích hoạt hàm upload của bạn
    uploadDoc(file, {
      onSuccess: () => {
        setIsToastOpen(true); 
        if (fileInputRef.current) fileInputRef.current.value = ''; 
      },
      onError: (err) => {
        alert("Lỗi tải file: " + err.message);
      }
    });
  };

  return (
    <div className="rounded-xl border-2 border-dashed border-white/10 bg-zinc-900/30 p-8 text-center transition-colors hover:border-white/20">
      
      {!isUploading ? (
        <div className="flex flex-col items-center gap-3">
          <div className="rounded-full bg-blue-500/10 p-3 text-blue-400">
            <UploadCloud className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-white">Nhấn để tải lên Tài liệu (PDF)</p>
            <p className="mt-1 text-xs text-zinc-500">Hỗ trợ PDF, DOCX tối đa 50MB</p>
          </div>
          
          <Button onClick={() => fileInputRef.current?.click()} size="sm">
            <FileUp className="mr-2 h-4 w-4" />
            Chọn file từ máy tính
          </Button>

          <input 
            type="file" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileChange}
            accept=".pdf,.docx,.txt"
          />
        </div>
      ) : (
        <div className="mx-auto max-w-sm space-y-3">
          <div className="flex justify-between text-sm font-medium">
            <span className="text-white">Đang đẩy file lên hệ thống ngầm...</span>
            <span className="text-blue-400">Đang xử lý</span>
          </div>
          <ProgressBar value={75} variant="default" />
          <p className="text-xs text-zinc-500">Vui lòng không đóng trình duyệt lúc này.</p>
        </div>
      )}

      <Toast 
        open={isToastOpen} 
        onOpenChange={setIsToastOpen} 
        variant="success"
        title="Tải lên hoàn tất"
        description="Tài liệu đã được đưa vào hàng đợi để bóc tách Vector."
      />
    </div>
  );
}