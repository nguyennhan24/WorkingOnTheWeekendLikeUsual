import React, { useCallback } from 'react';
import { Document } from 'src/features/admin/types';
import UploadZone from '../../../features/admin/knowledge-base/components/uploadzone';
import DocumentTable from '../../../features/admin/knowledge-base/components/documenttable';
import { X } from 'lucide-react';
import { useDocuments } from '../../../hooks/useDocuments';
import { useUploadDocument, useDeleteDocument } from '../../../hooks/useDocumentMutations';
import type { RAGDocument } from '../../../types';

interface KnowledgeBaseProps {
  onClose?: () => void;
}

function toTableDocument(doc: RAGDocument): Document {
  const sizeMatch = doc.size?.match(/^([\d.]+)\s*(\w+)?/i);
  const sizeNum = sizeMatch
    ? parseFloat(sizeMatch[1]) * (sizeMatch[2]?.toUpperCase() === 'MB' ? 1024 * 1024 : 1024)
    : 0;

  let status: Document['status'] = 'pending';
  if (doc.status === 'completed') status = 'completed';
  else if (doc.status === 'processing') status = 'processing';
  else if (doc.status === 'failed' || doc.status === 'error') status = 'failed';

  return {
    id: doc.id,
    name: doc.name,
    size: sizeNum,
    uploadDate: doc.uploadDate
      ? new Date(doc.uploadDate).toLocaleDateString('vi-VN')
      : '',
    status,
  };
}

export default function KnowledgeBasePage({ onClose }: KnowledgeBaseProps) {
  const { data: documents = [], isLoading, isError, refetch } = useDocuments();
  const { mutate: uploadDoc } = useUploadDocument();
  const { mutate: deleteDoc } = useDeleteDocument();

  const tableDocs = documents.map(toTableDocument);

  const handleFilesAdded = useCallback(
    (newFiles: File[]) => {
      newFiles.forEach((file) => {
        uploadDoc(file, {
          onSuccess: () => refetch(),
          onError: (err) => {
            alert(`Lỗi tải file "${file.name}": ${err.message}`);
          },
        });
      });
    },
    [uploadDoc, refetch]
  );

  const handleDeleteFile = (idToDelete: string) => {
    deleteDoc(idToDelete, {
      onSuccess: () => refetch(),
      onError: (err) => alert(`Lỗi xóa: ${err.message}`),
    });
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[95vh] overflow-y-auto bg-[#0a0a0a] text-gray-100 rounded-2xl shadow-2xl border border-gray-800 p-8 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 bg-gray-800/50 text-gray-400 hover:text-white hover:bg-red-500/80 rounded-full transition-all"
          title="Đóng cửa sổ"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-8 mt-2">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Knowledge Base</h1>
            <p className="text-gray-500 mt-2">Quản lý và nạp tri thức cho hệ thống RAG.</p>
          </div>

          <div className="bg-[#111] border border-gray-800 rounded-2xl p-6 shadow-xl">
            <UploadZone onFilesAdded={handleFilesAdded} />
          </div>

          {isError && (
            <p className="text-sm text-red-400 text-center">
              Không kết nối được backend. Kiểm tra API đang chạy tại port 8000.
            </p>
          )}

          {isLoading ? (
            <p className="text-sm text-zinc-500 text-center">Đang tải danh sách tài liệu...</p>
          ) : (
            <div className="bg-[#111] border border-gray-800 rounded-2xl p-6 shadow-xl">
              <DocumentTable documents={tableDocs} onDelete={handleDeleteFile} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
