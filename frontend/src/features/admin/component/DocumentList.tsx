import { useState } from "react";
import { useDocuments } from "../../../hooks/useDocuments";
import { useDeleteDocument } from "../../../hooks/useDocumentMutations";
import { Button } from "../../../component/common/Button/Button";
import { Modal } from "../../../component/common/Modal/Modal";
import { Toast } from "../../../component/common/Toast/Toast";
import { Trash2, FileText, Clock } from "lucide-react";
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

  if (isLoading) return (
    <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-500">
      <Clock className="h-4 w-4 animate-spin" /> Đang tải danh sách tài liệu...
    </div>
  );
  if (isError) return <p className="text-red-500">Lỗi mất kết nối với Backend!</p>;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-black/10 dark:border-white/10 bg-zinc-100 dark:bg-zinc-900/30 p-4">
        <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
          <FileText className="h-5 w-5 text-zinc-600 dark:text-zinc-500 dark:text-zinc-400" />
          Tài liệu đã vector hóa
        </h2>
        <ul className="divide-y divide-white/5">
          {documents?.map((doc: RAGDocument) => (
            <li key={doc.id} className="flex items-center justify-between py-3 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg px-2 -mx-2 transition-colors">
              <div>
                <p className="font-medium text-zinc-900 dark:text-white">{doc.name}</p>
                <p className="text-sm text-zinc-600 dark:text-zinc-500">Kích thước: {doc.size} - Trạng thái: {doc.status}</p>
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
        {documents?.length === 0 && (
          <div className="text-center py-8 text-zinc-600 dark:text-zinc-500">
            Chưa có tài liệu nào. Hãy tải lên tài liệu đầu tiên!
          </div>
        )}
      </div>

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
        <div className="rounded-md bg-red-900/20 p-3 text-sm text-red-400 border border-red-800/30">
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