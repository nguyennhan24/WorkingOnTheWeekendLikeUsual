import React from 'react';
import ChatWindow from './chatwindow';

export default function ChatPage() {
  return (
    // Bạn có thể tùy chỉnh chiều cao/rộng ở đây cho phù hợp với AppLayout của bạn
    // h-[calc(100vh-4rem)] dùng để trừ đi chiều cao của thanh Navbar/Header nếu có
    <div className="w-full h-screen bg-neutral-950 flex flex-col items-center justify-center pt-6 pb-6">
      <div className="w-full max-w-4xl h-full">
        <ChatWindow />
      </div>
    </div>
  );
}