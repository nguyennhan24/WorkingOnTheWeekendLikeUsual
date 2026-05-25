import { useState, useRef } from "react";
import { useUploadDocument } from "../../../hooks/useDocumentMutations";
import { Button } from "../../../component/common/Button/Button";
import { ProgressBar } from "../../../component/common/ProgressBar/ProgressBar";
import { Toast } from "../../../component/common/Toast/Toast";
import { UploadCloud, FileUp, FileType } from "lucide-react";

export function UploadZone() {
  // 1. KẾT NỐI VŨ KHÍ DATA
  const { mutateAsync: uploadDocAsync, isPending: isUploading } = useUploadDocument();

  // 2. TRẠNG THÁI GIAO DIỆN
  const [isToastOpen, setIsToastOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 3. LOGIC XỬ LÝ
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    const totalSize = files.reduce((acc, f) => acc + f.size, 0);
    const THRESHOLD = 10 * 1024 * 1024; // 10MB

    try {
      if (totalSize > THRESHOLD) {
        // Upload tuần tự (Sequential)
        for (const file of files) {
          await uploadDocAsync(file);
        }
      } else {
        // Upload song song (Parallel)
        await Promise.all(files.map(file => uploadDocAsync(file)));
      }

      setIsToastOpen(true); 
      if (fileInputRef.current) fileInputRef.current.value = ''; 
    } catch (err: any) {
      alert("Lỗi tải file: " + err.message);
    }
  };

  return (
    <div className="rounded-xl border-2 border-dashed border-black/10 dark:border-white/10 bg-zinc-100 dark:bg-zinc-900/30 p-8 text-center transition-colors hover:border-black/20 dark:border-white/20">
      
      {!isUploading ? (
        <div className="flex flex-col items-center gap-3">
          <div className="rounded-full bg-blue-500/10 p-3 text-blue-400">
            <UploadCloud className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-zinc-900 dark:text-white">Nhấn để tải lên Tài liệu (PDF)</p>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-500">Hỗ trợ PDF, DOCX tối đa 50MB</p>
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
            multiple
          />
        </div>
      ) : (
        <div className="mx-auto max-w-sm space-y-3">
          <div className="flex justify-between text-sm font-medium">
            <span className="text-zinc-900 dark:text-white">Đang đẩy file lên hệ thống ngầm...</span>
            <span className="text-blue-400">Đang xử lý</span>
          </div>
          <ProgressBar value={75} variant="default" />
          <p className="text-xs text-zinc-600 dark:text-zinc-500">Vui lòng không đóng trình duyệt lúc này.</p>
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