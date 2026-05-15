// src/hooks/useDocuments.ts
import { useQuery } from '@tanstack/react-query';
import { documentsService } from '../services/documentsService';
import type { RAGDocument } from '../types';

const ACTIVE_STATUSES = new Set(['pending', 'processing']);

function hasActiveDocuments(documents?: RAGDocument[]) {
  return Boolean(documents?.some((doc) => ACTIVE_STATUSES.has(doc.status)));
}

export const useDocuments = () => {
  return useQuery<RAGDocument[]>({
    queryKey: ['documents'],
    queryFn: documentsService.listDocuments,
    staleTime: 2000,
    refetchInterval: (query) => (hasActiveDocuments(query.state.data) ? 3000 : false),
  });
};

export const useDocumentsList = useDocuments;
