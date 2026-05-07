import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { chatService } from '../services/chatService';
import type { ChatMessage, ChatThread } from '../types';

export const useChatThreads = () => {
  return useQuery<ChatThread[]>({
    queryKey: ['chatThreads'],
    queryFn: chatService.fetchThreads,
    staleTime: 1000 * 60 * 5,
  });
};

export const useChatHistory = (sessionId: string) => {
  return useQuery<ChatMessage[]>({
    queryKey: ['chat', sessionId],
    queryFn: () => chatService.fetchChatHistory(sessionId),
    enabled: Boolean(sessionId),
    staleTime: 1000 * 60 * 3,
  });
};

export const useSendChatMessage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId, content }: { sessionId: string; content: string }) =>
      chatService.sendMessage(sessionId, content),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['chat', variables.sessionId] });
      queryClient.invalidateQueries({ queryKey: ['chatThreads'] });
    },
  });
};
