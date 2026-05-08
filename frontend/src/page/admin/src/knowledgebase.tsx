import React, { useState, useEffect } from 'react';
import { RAGConfig, Document } from 'src/features/admin/types';
import UploadZone from '../../../features/admin/knowledge-base/components/uploadzone';
import DocumentTable from '../../../features/admin/knowledge-base/components/documenttable';
import PipelineTracker from '../../../features/admin/knowledge-base/components/pipelinetracker';
import ConfigPanel from '../../../features/admin/knowledge-base/components/configpanel';
import { ArrowLeft } from 'lucide-react';
import { X } from 'lucide-react';

interface KnowledgeBaseProps {
  onClose?: () => void;
}

export default function KnowledgeBasePage({ onClose }: KnowledgeBaseProps) {
  // 1. QUẢN LÝ TRẠNG THÁI TẬP TRUNG
  const [config, setConfig] = useState<RAGConfig>({
    extractTable: true,
    extractImages: false,
    parseFormula: false,
  });

  const [files, setFiles] = useState<Document[]>([]);
  const [processingFile, setProcessingFile] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  // 2. CÁC HÀM XỬ LÝ SỰ KIỆN
  const handleToggle = (key: keyof RAGConfig) => {
    setConfig((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFilesAdded = (newFiles: File[]) => {
    const newDocs: Document[] = newFiles.map((file) => ({
      id: Math.random().toString(36).substring(7),
      name: file.name,
      size: file.size,
      uploadDate: new Date().toLocaleDateString('vi-VN'),
      status: 'pending',
      progress: 0,
    }));
    setFiles((prev) => [...prev, ...newDocs]);
  };

  const handleDeleteFile = (idToDelete: string) => {
    setFiles((prev) => prev.filter((file) => file.id !== idToDelete));
  };

  // 3. LOGIC HÀNG ĐỢI & XỬ LÝ AI
  useEffect(() => {
    if (processingFile) return;

    const nextFile = files.find((f) => f.status === 'pending');

    if (nextFile) {
      setProcessingFile(nextFile.name);
      setProgress(0);

      setFiles((current) =>
        current.map((doc) =>
          doc.id === nextFile.id ? { ...doc, status: 'processing' } : doc
        )
      );
    }
  }, [files, processingFile]); 

  useEffect(() => {
    if (!processingFile) return;

    let currentProgress = 0;
    
    let stepBoost = 15;
    if (config.extractImages) stepBoost -= 5;
    if (config.parseFormula) stepBoost -= 5;
    if (config.extractTable) stepBoost -= 2;

    const interval = setInterval(() => {
      currentProgress += Math.floor(Math.random() * stepBoost) + 2;

      if (currentProgress >= 100) {
        currentProgress = 100;
        clearInterval(interval);

        setTimeout(() => {
          setFiles((current) =>
            current.map((doc) =>
              doc.name === processingFile ? { ...doc, status: 'completed' } : doc
            )
          );
          setProcessingFile(null); 
        }, 1000);
      }
      setProgress(currentProgress);
    }, 800);

    return () => clearInterval(interval);
    
  }, [processingFile, config]); 

  // 4. GIAO DIỆN (LAYOUT - ĐÃ ĐƯỢC NÂNG CẤP THÀNH MODAL)
  return (
    // LỚP NỀN MỜ (Backdrop): Phủ đen toàn màn hình, chặn người dùng tương tác với web bên dưới
    // Bấm vào vùng mờ này sẽ gọi hàm onClose
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 sm:p-8 transition-all"
      onClick={onClose}
    >
      {/* KHUNG NỘI DUNG CHÍNH (Modal Box) */}
      {/* e.stopPropagation() rất quan trọng: Nó ngăn không cho sự kiện click lan ra vùng nền mờ, tránh việc đang click trong bảng lại bị tắt đi */}
      <div 
        className="w-full max-w-6xl max-h-[95vh] overflow-y-auto bg-[#0a0a0a] text-gray-100 rounded-2xl shadow-2xl border border-gray-800 p-8 relative animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Nút Tắt (X) ở góc trên cùng bên phải */}
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 bg-gray-800/50 text-gray-400 hover:text-white hover:bg-red-500/80 rounded-full transition-all"
          title="Đóng cửa sổ"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-8 mt-2">
          {/* Tiêu đề */}
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Knowledge Base</h1>
            <p className="text-gray-500 mt-2">Quản lý và nạp tri thức cho hệ thống RAG.</p>
          </div>

          {/* Khối phía trên: Upload & Config */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2 bg-[#111] border border-gray-800 rounded-2xl p-6 shadow-xl">
              <UploadZone onFilesAdded={handleFilesAdded} />
            </div>
            {/* <div className="md:col-span-1 bg-[#111] border border-gray-800 rounded-2xl p-6 shadow-xl">
              <ConfigPanel config={config} onToggle={handleToggle} />
            </div> */}
          </div>

          {/* Khối giữa: Tracker */}
          {processingFile && (
            <div className="animate-in fade-in slide-in-from-top-4 duration-500">
              <PipelineTracker fileName={processingFile} progress={progress} />
            </div>
          )}

          {/* Khối dưới: Bảng quản lý */}
          <div className="bg-[#111] border border-gray-800 rounded-2xl p-6 shadow-xl">
            <DocumentTable 
              documents={files}
              onDelete={handleDeleteFile} 
            />
          </div>
        </div>
      </div>
    </div>
  );
}