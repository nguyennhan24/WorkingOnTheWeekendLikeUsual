import React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface ModalProps {
  isOpen: boolean; // Trạng thái đóng/mở
  onClose: (open: boolean) => void; // Hàm gọi khi bấm tắt
  title?: string; // Tiêu đề to
  description?: string; // Đoạn mô tả nhỏ
  children: React.ReactNode; // Nội dung chính (form, chữ, ảnh...) bên trong
  footer?: React.ReactNode; // Khu vực để nút Xác nhận/Hủy ở dưới cùng
}

export const Modal = ({ isOpen, onClose, title, description, children, footer }: ModalProps) => {
  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={onClose}>
      <DialogPrimitive.Portal>
        {/* Lớp nền đen mờ (Backdrop) */}
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        
        {/* Khung nội dung Modal nổi lên giữa màn hình */}
        <DialogPrimitive.Content className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border border-slate-200 bg-white p-6 shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 sm:rounded-xl">
          
          {/* Phần Header của Modal */}
          {(title || description) && (
            <div className="flex flex-col space-y-1.5 text-center sm:text-left">
              {title && <DialogPrimitive.Title className="text-lg font-semibold leading-none tracking-tight text-slate-900">{title}</DialogPrimitive.Title>}
              {description && <DialogPrimitive.Description className="text-sm text-slate-500">{description}</DialogPrimitive.Description>}
            </div>
          )}
          
          {/* Phần ruột (Bỏ gì vào cũng được) */}
          <div className="py-2">
            {children}
          </div>

          {/* Phần Footer (Chứa các nút bấm) */}
          {footer && (
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2">
              {footer}
            </div>
          )}
          
          {/* Nút X ở góc phải trên cùng */}
          <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 disabled:pointer-events-none">
            <X className="h-4 w-4 text-slate-500" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
          
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};