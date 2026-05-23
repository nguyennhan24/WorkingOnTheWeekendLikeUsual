import React from "react";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ProfileModal({ isOpen, onClose }: ProfileModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
      <div className="bg-[#1e1e1e] border border-gray-700 rounded-xl shadow-2xl w-full max-w-md p-6 text-white relative">
        {/* Nút X để đóng */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white"
        >
          ✕
        </button>

        <h2 className="text-xl font-bold mb-4">Profile Settings</h2>

        {/* Nội dung tĩnh giả lập (Sẽ thay bằng data thật từ API sau) */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Email</label>
            <input
              disabled
              type="text"
              value="admin@example.com"
              className="w-full bg-[#2d2d2d] rounded-md px-3 py-2 text-gray-300 border border-gray-600 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              Quyền hạn
            </label>
            <p className="font-medium text-blue-400">User / Admin</p>
          </div>
          <div className="pt-4 border-t border-gray-700">
            <h3 className="text-sm font-semibold mb-2">Thống kê API</h3>
            <p className="text-sm text-gray-300">
              Tokens đã sử dụng:{" "}
              <span className="font-bold text-green-400">12,450</span>
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-md font-medium transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
