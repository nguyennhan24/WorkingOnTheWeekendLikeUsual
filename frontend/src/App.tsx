import { Routes, Route, useNavigate } from 'react-router-dom';
import { useState } from "react";
import { Sparkles } from "lucide-react";

// Import Layout và Components
import { AppLayout } from "./layout/AppLayout";
import { Button } from "./component/common/Button/Button";
import { ProgressBar } from "./component/common/ProgressBar/ProgressBar";

// Import các trang (Pages)
import KnowledgeBasePage from "./page/admin/src/knowledgebase";
import ChatPage from "./features/chat/chatpage"; // Thêm import ChatPage của bạn vào đây
import ChatDashboard, {ChatSession} from "./features/chat/chatdashboard"; // Thêm import ChatPage của bạn vào đây
import FoundersPage from './page/admin/founder';
import SubscriptionPage from './page/admin/subscriptionpage';
// 2. Component App bây giờ sẽ chỉ làm nhiệm vụ điều hướng (Routing)
export default function App() {
  const navigate = useNavigate();
  
  // 1. Khởi tạo State chứa danh sách chat (Bạn phải có đoạn này)
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([
    { 
      id: '1', 
      title: 'Minh', 
      lastMessage: 'Gemini', 
      timestamp: 'Vừa xong' 
    },
    { 
      id: '2', 
      title: 'Nhân', 
      lastMessage: 'Claude', 
      timestamp: 'Vừa xong' 
    },
    { 
      id: '3', 
      title: 'Dũng', 
      lastMessage: 'ChatGPT', 
      timestamp: 'Vừa xong' 
    },
    { 
      id: '4', 
      title: 'Trung', 
      lastMessage: 'Antigravity', 
      timestamp: 'Vừa xong' 
    }
  ]);

  // 2. Khởi tạo hàm xử lý tạo chat mới
  const handleNewChat = () => {
    const newId = Date.now().toString();
    const newSession: ChatSession = {
      id: newId,
      title: `Cuộc trò chuyện mới #${chatSessions.length + 1}`,
      lastMessage: 'Chưa có tin nhắn...',
      timestamp: 'Vừa xong'
    };
    
    // Cập nhật state
    setChatSessions([newSession, ...chatSessions]);
    // Chuyển trang
    navigate(`/chat?id=${newId}`);
  };

  return (
    <Routes>
      {/* Truyền sessions vào AppLayout thông qua props */}
      <Route element={<AppLayout sessions={chatSessions} onNewChat={handleNewChat}/>}>
        <Route path="/" element={
          <ChatDashboard sessions={chatSessions} onNewChat={handleNewChat} />
        } />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/subscription" element={<SubscriptionPage />} />
        <Route path="/founders" element={<FoundersPage />} />
      </Route>
    </Routes>
  );
}