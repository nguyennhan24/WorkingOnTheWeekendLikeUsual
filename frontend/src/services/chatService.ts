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
    return apiClient.get(`/chat/${sessionId}`);
  },

  sendMessage: async (sessionId: string, content: string): Promise<ChatMessage> => {
    if (import.meta.env.VITE_USE_MOCK === 'true') {
      return sendMockChatMessage(sessionId, content);
    }
    return apiClient.post(`/chat/${sessionId}/message`, { content });
  },
};
