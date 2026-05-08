import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, FileType } from 'lucide-react';

// Khai báo cổng giao tiếp
interface UploadZoneProps {
  onFilesAdded: (files: File[]) => void;
}

// Xử lý logic kéo thả 
export default function UploadZone({ onFilesAdded }: UploadZoneProps) {
  // Hàm này sẽ chạy khi người dùng thả file vào, nếu file hợp lệ thì pass. Còn callback là để ghi nhớ hàm,chỉ tạo lại khi onFilesAdded bị thay đổi
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onFilesAdded(acceptedFiles);
    }
  }, [onFilesAdded]);

  // Cấu hình dropzone (Chỉ nhận file PDF). Khở tạo bộ máy kéo thả của thư viện react-dropzone
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
        'application/pdf': ['.pdf'],
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'], // File Word
        'text/plain': ['.txt'],     // File Text thường
        'text/markdown': ['.md'],   // File Markdown
        'text/csv': ['.csv']        // File dữ liệu bảng
    }
  });

  return (
    <div className="flex flex-col h-full">
      <h3 className="font-semibold mb-6 text-white text-lg border-b border-gray-800 pb-2">
        Tải lên Tài liệu
      </h3>
      
      {/* Khu vực nét đứt kéo thả */}
      <div 
        {...getRootProps()} 
        //Hiệu ứng khi người dùng kéo thả file vào
        className={`flex-1 flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-10 cursor-pointer transition-colors
          ${isDragActive ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700 bg-[#151515] hover:border-gray-500 hover:bg-[#1a1a1a]'}
        `}
      >
        <input {...getInputProps()} />
        
        <div className="p-4 bg-gray-800/50 rounded-full mb-4">
          <UploadCloud className={`w-10 h-10 ${isDragActive ? 'text-blue-400' : 'text-gray-400'}`} />
        </div>
        
        <h4 className="text-white font-medium text-lg mb-2">
          {isDragActive ? 'Thả file vào đây...' : 'Kéo thả file PDF vào đây'}
        </h4>
        <p className="text-gray-500 text-sm text-center max-w-sm mb-6">
            Hỗ trợ PDF, DOCX, TXT, MD, CSV. Hệ thống sẽ tự động phân tách và nhúng dữ liệu vào Knowledge Base.        
        </p>
        
        <button className="px-6 py-2 bg-white text-black font-medium rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2 text-sm">
          <FileType className="w-4 h-4" />
          Chọn tệp từ máy tính
        </button>
      </div>
    </div>
  );
}