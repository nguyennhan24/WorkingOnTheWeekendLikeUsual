import apiClient from './apiClient';
import { fetchMockChatHistory, fetchMockChatThreads, sendMockChatMessage } from './mockData';
import type { ChatMessage, ChatThread } from '../types';
import { useAuthStore } from '../store/useAuthStore';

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
    try {
      const data = await apiClient.get(`/chat/${sessionId}`) as Array<{
        role: 'user' | 'assistant';
        content: string;
      }>;
      if (!data || !Array.isArray(data)) return [];
      return data.map((item, index) => ({
        id: `${sessionId}-${index}`,
        role: item.role,
        content: item.content,
        createdAt: new Date().toISOString(),
        isMarkdown: true,
      }));
    } catch (error: any) {
      // New chat sessions don't have a thread yet - return empty array instead of crashing
      if (error?.response?.status === 404) {
        return [];
      }
      throw error;
    }
  },

  sendMessage: async (sessionId: string, content: string): Promise<ChatMessage> => {
    if (import.meta.env.VITE_USE_MOCK === 'true') {
      return sendMockChatMessage(sessionId, content);
    }
    return apiClient.post(`/chat/${sessionId}/message`, { content });
  },

  deleteChatSession: async (sessionId: string): Promise<void> => {
    if (import.meta.env.VITE_USE_MOCK === 'true') {
      console.log("Mock delete session:", sessionId);
      return Promise.resolve();
    }
    return apiClient.delete(`/chat/threads/${sessionId}`);
  },

  // NEW: Streaming endpoint support using fetch with ReadableStream
  streamChatMessage: async (
    sessionId: string,
    question: string,
    onToken: (token: string) => void,
    onSources: (sources: any[]) => void,
    onComplete: (fullMessage: string) => void,
    onError: (error: string) => void
  ): Promise<void> => {
    try {
      console.log('[CHAT_SERVICE] Starting stream for question:', question);
      
      const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';
      const token = useAuthStore.getState().token;
      
      const response = await fetch(`${baseURL}/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          question: question,
          session_id: sessionId,
          top_k: 5,
          stream_format: 'sse',
        }),
      });

      console.log('[CHAT_SERVICE] Response status:', response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[CHAT_SERVICE] Error response:', errorText);
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullMessage = '';
      let buffer = '';

      console.log('[CHAT_SERVICE] Starting to read stream...');

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            console.log('[CHAT_SERVICE] Stream ended normally');
            break;
          }

          // Decode chunk and add to buffer
          buffer += decoder.decode(value, { stream: true });

          // Process complete SSE events (separated by double newlines)
          const events = buffer.split('\n\n');

          // Keep the last incomplete event in buffer
          buffer = events[events.length - 1];

          // Process all complete events
          for (let i = 0; i < events.length - 1; i++) {
            const event = events[i].trim();
            if (!event) continue;

            try {
              // Parse SSE format
              const lines = event.split('\n');
              let eventType = '';
              let eventData = '';

              for (const line of lines) {
                if (line.startsWith('event:')) {
                  eventType = line.substring(6).trim();
                } else if (line.startsWith('data:')) {
                  eventData = line.substring(5).trim();
                }
              }

              if (!eventData) continue;

              const data = JSON.parse(eventData);

              if (eventType === 'token') {
                const token = data.content || '';
                if (token) {
                  fullMessage += token;
                  onToken(token);
                }
              } else if (eventType === 'sources') {
                if (data.sources && Array.isArray(data.sources)) {
                  onSources(data.sources);
                }
              } else if (eventType === 'session') {
                console.log('[CHAT_SERVICE] Session established:', data.session_id);
              } else if (eventType === 'done') {
                console.log('[CHAT_SERVICE] Stream completed. Total message length:', fullMessage.length);
                onComplete(fullMessage);
                reader.cancel();
                return;
              } else if (eventType === 'error') {
                throw new Error(data.message || 'Unknown error from backend');
              }
            } catch (parseError) {
              console.error('[CHAT_SERVICE] Failed to parse SSE event:', event, parseError);
            }
          }
        }
      } finally {
        reader.cancel();
      }

      // If stream ended without explicit 'done' event, complete anyway
      if (fullMessage) {
        console.log('[CHAT_SERVICE] Completing without explicit done event');
        onComplete(fullMessage);
      } else {
        console.warn('[CHAT_SERVICE] Stream ended with empty message');
        onError('Empty response from server');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Connection error';
      console.error('[CHAT_SERVICE] Streaming error:', errorMessage);
      onError(errorMessage);
    }
  },
};
