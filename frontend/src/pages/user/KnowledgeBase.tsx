import React, { useEffect, useState } from "react";
import { FileText, Search, Loader2 } from "lucide-react";

// Định nghĩa kiểu dữ liệu khớp với API trả về
interface DocumentData {
  id: string;
  filename: string;
  uploaded_at: string;
  status: string;
}

export default function KnowledgeBase() {
  const [documents, setDocuments] = useState<DocumentData[]>([]);
  const [loading, setLoading] = useState(true);

  // Lấy dữ liệu từ Backend khi vừa mở trang
  useEffect(() => {
    // Gọi thẳng vào API backend của bạn (cổng 8000)
    fetch("http://localhost:8000/api/v1/documents")
      .then((res) => {
        if (!res.ok) throw new Error("Network response was not ok");
        return res.json();
      })
      .then((data) => {
        setDocuments(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Lỗi lấy tài liệu:", err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="flex h-full w-full flex-col text-white">
      {/* Header của trang */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <FileText className="h-8 w-8 text-blue-500" />
          Knowledge Base
        </h1>
        <p className="mt-2 text-gray-400">
          Khám phá kho dữ liệu kiến thức mà Trợ lý AI đang sử dụng để trả lời
          câu hỏi của bạn.
        </p>
      </div>

      {/* Vùng hiển thị nội dung chính */}
      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
        {loading ? (
          // Trạng thái đang tải (Loading)
          <div className="flex h-40 items-center justify-center text-gray-400">
            <Loader2 className="h-8 w-8 animate-spin mr-3 text-blue-500" />
            <span>Đang tải danh sách tài liệu...</span>
          </div>
        ) : documents.length === 0 ? (
          // Trạng thái trống (Empty State)
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-zinc-900/30 py-20 text-center">
            <Search className="h-12 w-12 text-zinc-600 mb-4" />
            <h3 className="text-lg font-medium text-zinc-300">
              Chưa có tài liệu nào
            </h3>
            <p className="text-sm text-zinc-500 mt-1 max-w-sm">
              Hệ thống hiện tại chưa được nạp bất kỳ tài liệu nào. Vui lòng liên
              hệ Admin để tải lên.
            </p>
          </div>
        ) : (
          // Danh sách tài liệu dạng Lưới (Grid)
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="group flex flex-col justify-between rounded-xl border border-white/10 bg-zinc-900 p-5 hover:border-blue-500/50 hover:bg-zinc-800 transition-all duration-300"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <h3
                      className="truncate text-base font-semibold text-zinc-100"
                      title={doc.filename}
                    >
                      {doc.filename}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-500">
                      ID: {doc.id.substring(0, 8)}...
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-4">
                  <span className="text-xs font-medium text-zinc-400">
                    {new Date(doc.uploaded_at).toLocaleDateString("vi-VN")}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      doc.status === "processed"
                        ? "bg-green-500/10 text-green-400"
                        : "bg-yellow-500/10 text-yellow-400"
                    }`}
                  >
                    {doc.status === "processed" ? "Sẵn sàng" : "Đang xử lý"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
