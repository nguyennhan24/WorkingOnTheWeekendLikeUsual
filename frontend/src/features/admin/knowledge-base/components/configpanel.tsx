import React from 'react';
// Import kiểu dữ liệu RAGConfig từ file types.ts của bạn
import { RAGConfig } from '../../types';

// 1. ĐỊNH NGHĨA KIỂU DỮ LIỆU CHUẨN XÁC (Đây là chỗ fix lỗi ban nãy)
// Chúng ta bắt buộc phải khai báo rõ ràng Component này nhận vào những gì
interface ConfigPanelProps {
  config: RAGConfig; // Nhận cục state config từ trang cha
  onToggle: (key: keyof RAGConfig) => void; // Nhận cái hàm đổi state từ trang cha
}

// 2. KHAI BÁO COMPONENT VÀ GẮN KIỂU DỮ LIỆU VÀO
export default function ConfigPanel({ config, onToggle }: ConfigPanelProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Tiêu đề của bảng */}
      <h3 className="font-semibold mb-6 text-zinc-900 dark:text-white text-lg border-b border-gray-800 pb-2">
        Cấu hình xử lý AI
      </h3>
      
      <div className="space-y-5">
        
        {/* Hàng 1: Trích xuất Bảng biểu */}
        <div 
          className="flex items-center justify-between cursor-pointer group" 
          onClick={() => onToggle('extractTable')}
        >
          <span className="text-gray-300 text-sm group-hover:text-zinc-900 dark:text-white transition-colors">
            Trích xuất Bảng biểu
          </span>
          {/* Nút Toggle tự chế */}
          <div className={`w-11 h-6 rounded-full transition-colors relative ${config.extractTable ? 'bg-blue-600' : 'bg-gray-600'}`}>
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform transform duration-200 ${config.extractTable ? 'translate-x-6' : 'translate-x-1'}`} />
          </div>
        </div>

        {/* Hàng 2: Nhận diện Hình ảnh */}
        <div 
          className="flex items-center justify-between cursor-pointer group" 
          onClick={() => onToggle('extractImages')}
        >
          <span className="text-gray-300 text-sm group-hover:text-zinc-900 dark:text-white transition-colors">
            Nhận diện Hình ảnh
          </span>
          <div className={`w-11 h-6 rounded-full transition-colors relative ${config.extractImages ? 'bg-blue-600' : 'bg-gray-600'}`}>
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform transform duration-200 ${config.extractImages ? 'translate-x-6' : 'translate-x-1'}`} />
          </div>
        </div>

        {/* Hàng 3: Phân tích Công thức */}
        <div 
          className="flex items-center justify-between cursor-pointer group" 
          onClick={() => onToggle('parseFormula')}
        >
          <span className="text-gray-300 text-sm group-hover:text-zinc-900 dark:text-white transition-colors">
            Phân tích Công thức
          </span>
          <div className={`w-11 h-6 rounded-full transition-colors relative ${config.parseFormula ? 'bg-blue-600' : 'bg-gray-600'}`}>
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform transform duration-200 ${config.parseFormula ? 'translate-x-6' : 'translate-x-1'}`} />
          </div>
        </div>

      </div>
    </div>
  );
}