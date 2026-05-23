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
import KnowledgeBase from "./pages/user/KnowledgeBase";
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

  return (
    <ToastProvider swipeDirection="right">
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          element={
            <ProtectedRoute>
              <AppLayout sessions={chatSessions} onNewChat={handleNewChat} />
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
