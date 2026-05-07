import { Routes, Route } from 'react-router-dom';
import { useState } from 'react';
import { AppLayout } from './layout/AppLayout';
import { ProtectedRoute } from './features/auth/ProtectedRoute';
import { Login } from './features/auth/Login';
import { AdminPage } from './pages/admin/AdminPage';
import ChatPage from './features/chat/chatpage';
import ChatDashboard, { ChatSession } from './features/chat/chatdashboard';
import FoundersPage from './page/admin/founder';
import SubscriptionPage from './page/admin/subscriptionpage';

export default function App() {
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([
    {
      id: '1',
      title: 'Minh',
      lastMessage: 'Gemini',
      timestamp: 'Vừa xong',
    },
    {
      id: '2',
      title: 'Nhân',
      lastMessage: 'Claude',
      timestamp: 'Vừa xong',
    },
    {
      id: '3',
      title: 'Dũng',
      lastMessage: 'ChatGPT',
      timestamp: 'Vừa xong',
    },
    {
      id: '4',
      title: 'Trung',
      lastMessage: 'Antigravity',
      timestamp: 'Vừa xong',
    },
  ]);

  const handleNewChat = () => {
    const newId = Date.now().toString();
    const newSession: ChatSession = {
      id: newId,
      title: `Cuộc trò chuyện mới #${chatSessions.length + 1}`,
      lastMessage: 'Chưa có tin nhắn...',
      timestamp: 'Vừa xong',
    };

    setChatSessions([newSession, ...chatSessions]);
  };

  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout sessions={chatSessions} onNewChat={handleNewChat} />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<ChatDashboard sessions={chatSessions} onNewChat={handleNewChat} />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/subscription" element={<SubscriptionPage />} />
        <Route path="/founders" element={<FoundersPage />} />
      </Route>

      <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminPage /></ProtectedRoute>} />
      <Route path="*" element={<ProtectedRoute><ChatDashboard sessions={chatSessions} onNewChat={handleNewChat} /></ProtectedRoute>} />
    </Routes>
  );
}
