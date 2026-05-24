import React from 'react';
import { Document } from '../../types';
import { FileText, CheckCircle, Clock, Loader2, Trash2, AlertCircle } from 'lucide-react';

// Xác định rõ định dạng document mà ta truyền vào
interface DocumentTableProps {
  documents: Document[];
  onDelete: (id: string) => void
}

export default function DocumentTable({ documents, onDelete }: DocumentTableProps) {
  const getStatusDisplay = (status: Document['status']) => {
    switch (status) {
      case 'completed': return <span className="flex items-center gap-1.5 text-emerald-400 bg-emerald-400/10 px-2.5 py-1 rounded-full text-xs font-medium"><CheckCircle className="w-3.5 h-3.5" /> Hoàn thành</span>;
      case 'processing': return <span className="flex items-center gap-1.5 text-blue-400 bg-blue-400/10 px-2.5 py-1 rounded-full text-xs font-medium"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang xử lý</span>;
      case 'failed': return <span className="flex items-center gap-1.5 text-red-400 bg-red-400/10 px-2.5 py-1 rounded-full text-xs font-medium"><AlertCircle className="w-3.5 h-3.5" /> Lỗi</span>;
      default: return <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-500 dark:text-gray-400 bg-gray-400/10 px-2.5 py-1 rounded-full text-xs font-medium"><Clock className="w-3.5 h-3.5" /> Đang chờ</span>;
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="flex flex-col h-full">
      <h3 className="font-semibold mb-4 text-zinc-900 dark:text-white text-lg border-b border-gray-800 pb-2">
        Tài liệu đã tải lên ({documents.length})
      </h3>
      
      {documents.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-gray-500">
          <FileText className="w-12 h-12 mb-3 opacity-20" />
          <p>Chưa có tài liệu nào trong hệ thống.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-600 dark:text-zinc-500 dark:text-gray-400">
            <thead className="text-xs uppercase bg-[#1a1a1a] text-zinc-600 dark:text-zinc-500 dark:text-gray-400">
              <tr>
                <th className="px-4 py-3 rounded-tl-lg">Tên tài liệu</th>
                <th className="px-4 py-3">Kích thước</th>
                <th className="px-4 py-3">Ngày tải lên</th>
                <th className="px-4 py-3">Trạng thái</th>
                {/* Thêm tiêu đề cột thao tác */}
                <th className="px-4 py-3 rounded-tr-lg text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => (
                <tr key={doc.id} className="border-b border-gray-800 hover:bg-[#151515] transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-200 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-gray-500" />
                    {doc.name}
                  </td>
                  <td className="px-4 py-3">{formatSize(doc.size)}</td>
                  <td className="px-4 py-3">{doc.uploadDate}</td>
                  <td className="px-4 py-3">{getStatusDisplay(doc.status)}</td>
                  
                  {/* Nút Xóa */}
                  <td className="px-4 py-3 text-right">
                    {/* Chỉ hiện nút xóa khi file KHÔNG PHẢI đang xử lý */}
                    {doc.status !== 'processing' && (
                      <button 
                        onClick={() => onDelete(doc.id)}
                        className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-all"
                        title="Xóa tài liệu"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}