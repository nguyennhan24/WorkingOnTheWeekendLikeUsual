// src/hooks/useDocuments.ts
import { useQuery } from '@tanstack/react-query';
import { documentsService } from '../services/documentsService';
import type { RAGDocument } from '../types';

export const useDocuments = () => {
  return useQuery<RAGDocument[]>({
    queryKey: ['documents'],
    queryFn: documentsService.listDocuments,
    staleTime: 1000 * 60 * 5,
  });
};

export const useDocumentsList = useDocuments;
