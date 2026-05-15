import apiClient from './apiClient';
import { fetchMockChatHistory, fetchMockChatThreads, sendMockChatMessage } from './mockData';
import type { ChatMessage, ChatThread } from '../types';

export const chatService = {
  fetchThreads: async (): Promise<ChatThread[]> => {
    if (import.meta.env.VITE_USE_MOCK === 'true') {
      return fetchMockChatThreads();
    }
    return apiClient.get('/chat/threads');
  },

  fetchChatHistory: async (sessionId: string): Promise<ChatMessage[]> => {
    if (import.meta.env.VITE_USE_MOCK === 'true') {
      return fetchMockChatHistory(sessionId);
    }
    const data = await apiClient.get(`/chat/${sessionId}`) as Array<{
      role: 'user' | 'assistant';
      content: string;
    }>;
    return data.map((item, index) => ({
      id: `${sessionId}-${index}`,
      role: item.role,
      content: item.content,
      createdAt: new Date().toISOString(),
    }));
  },

  sendMessage: async (sessionId: string, content: string): Promise<ChatMessage> => {
    if (import.meta.env.VITE_USE_MOCK === 'true') {
      return sendMockChatMessage(sessionId, content);
    }
    return apiClient.post(`/chat/${sessionId}/message`, { content });
  },
};
