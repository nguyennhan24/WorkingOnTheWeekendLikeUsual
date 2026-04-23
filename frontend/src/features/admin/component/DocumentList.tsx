import { useState } from "react";
import { useDocuments } from "../../../hooks/useDocuments";
import { useDeleteDocument } from "../../../hooks/useDocumentMutations";
import { Button } from "../../../component/common/Button/Button";
import { Modal } from "../../../component/common/Modal/Modal";
import { Toast } from "../../../component/common/Toast/Toast";
import { Trash2 } from "lucide-react";

// BỔ SUNG: Import khuôn mẫu dữ liệu vào để TypeScript biết 'doc' là cái gì
import { RAGDocument } from "../../../types"; 

export function DocumentList() {
  const { data: documents, isLoading, isError } = useDocuments();
  const { mutate: deleteDoc, isPending: isDeleting } = useDeleteDocument();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [docToDelete, setDocToDelete] = useState<string | null>(null);
  const [isToastOpen, setIsToastOpen] = useState(false);

  const handleOpenModal = (id: string) => {
    setDocToDelete(id);
    setIsModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!docToDelete) return;
    deleteDoc(docToDelete, {
      onSuccess: () => {
        setIsModalOpen(false);
        setIsToastOpen(true);
        setDocToDelete(null);
      },
      onError: (err) => {
        alert("Có lỗi xảy ra: " + err.message);
        setIsModalOpen(false);
      }
    });
  };

  if (isLoading) return <p className="text-slate-500">Đang tải danh sách tài liệu từ Server...</p>;
  if (isError) return <p className="text-red-500">Lỗi mất kết nối với Backend!</p>;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="mb-4 text-lg font-semibold">Tài liệu đã vector hóa</h2>
        <ul className="divide-y divide-slate-100">
          {/* FIX LỖI 1: Ép kiểu (doc: RAGDocument) để TypeScript không phàn nàn nữa */}
          {documents?.map((doc: RAGDocument) => (
            <li key={doc.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium text-slate-800">{doc.name}</p>
                <p className="text-sm text-slate-500">Kích thước: {doc.size} - Trạng thái: {doc.status}</p>
              </div>
              
              <Button 
                variant="danger" 
                size="sm" 
                onClick={() => handleOpenModal(doc.id)}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Xóa
              </Button>
            </li>
          ))}
        </ul>
      </div>

      {/* FIX LỖI 2: Tách thẻ Modal ra và thêm nội dung (children) vào giữa */}
      <Modal
        isOpen={isModalOpen}
        onClose={setIsModalOpen}
        title="Xác nhận xóa tài liệu"
        description="Tài liệu sẽ bị xóa khỏi VectorDB (Qdrant) và Object Storage (MinIO)."
        footer={
          <>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>Hủy</Button>
            <Button variant="danger" isLoading={isDeleting} onClick={handleConfirmDelete}>
              {isDeleting ? "Đang xóa..." : "Xóa vĩnh viễn"}
            </Button>
          </>
        }
      >
        {/* ĐÂY LÀ PHẦN CHILDREN BỊ THIẾU CỦA MINH */}
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-800 border border-red-200">
          Cảnh báo: Hành động này không thể hoàn tác. Sẽ mất một chút thời gian để hệ thống đồng bộ lại Qdrant.
        </div>
      </Modal>

      <Toast 
        open={isToastOpen} 
        onOpenChange={setIsToastOpen} 
        variant="success"
        title="Xóa thành công"
        description="Đã gỡ bỏ tài liệu khỏi hệ thống RAG."
      />
    </div>
  );
}