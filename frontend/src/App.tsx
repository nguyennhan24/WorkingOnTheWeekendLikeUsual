import { Routes, Route } from "react-router-dom";
import { useState, useEffect } from "react";
import { AppLayout } from "./layout/AppLayout";
import { ProtectedRoute } from "./features/auth/ProtectedRoute";
import { Login } from "./features/auth/Login";
import { AdminPage } from "./pages/admin/AdminPage";
import ChatPage from "./features/chat/chatpage";
import ChatDashboard, { ChatSession } from "./features/chat/chatdashboard";
import FoundersPage from "./page/admin/founder";
import SubscriptionPage from "./page/admin/subscriptionpage";
import { useAuthStore } from "./store/useAuthStore";
import { chatService } from "./services/chatService";
import { ToastProvider, ToastViewport } from "./component/common/Toast/Toast";

export default function App() {
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (isAuthenticated) {
      chatService
        .fetchThreads()
        .then((data: any) => {
          setChatSessions(data);
        })
        .catch((err) => {
          console.error("Error fetching threads:", err);
          // If the backend is unreachable or returns 401, log out to prevent being stuck
          useAuthStore.getState().logout();
        });
    } else {
      setChatSessions([]);
    }
  }, [isAuthenticated]);

  const handleNewChat = () => {
    const newId = crypto.randomUUID();
    const newSession: ChatSession = {
      id: newId,
      title: `Cuộc trò chuyện mới`,
      lastMessage: "Chưa có tin nhắn...",
      timestamp: "Vừa xong",
    };

    setChatSessions([newSession, ...chatSessions]);
  };

  const handleDeleteChat = async (id: string) => {
    try {
      await chatService.deleteChatSession(id);
    } catch (err: any) {
      // Nếu là 404 (Not Found) tức là chat chưa từng được lưu ở backend (chưa gửi tin nhắn nào)
      // thì chúng ta cứ bỏ qua lỗi và xóa nó khỏi UI.
      if (err?.response?.status !== 404) {
        console.error("Lỗi khi xóa cuộc trò chuyện", err);
        return; // Không xóa khỏi UI nếu là lỗi hệ thống thật sự
      }
    }
    // Xóa khỏi UI dù thành công hay 404
    setChatSessions((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <ToastProvider swipeDirection="right">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          element={
            <ProtectedRoute>
              <AppLayout
                sessions={chatSessions}
                onNewChat={handleNewChat}
                onDeleteChat={handleDeleteChat}
              />
            </ProtectedRoute>
          }
        >
          <Route
            path="/"
            element={
              <ChatDashboard
                sessions={chatSessions}
                onNewChat={handleNewChat}
              />
            }
          />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/subscription" element={<SubscriptionPage />} />
          <Route path="/founders" element={<FoundersPage />} />
          <Route path="/documents" element={<KnowledgeBase />} />
        </Route>

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="*"
          element={
            <ProtectedRoute>
              <ChatDashboard
                sessions={chatSessions}
                onNewChat={handleNewChat}
              />
            </ProtectedRoute>
          }
        />
      </Routes>
      <ToastViewport />
    </ToastProvider>
  );
}
