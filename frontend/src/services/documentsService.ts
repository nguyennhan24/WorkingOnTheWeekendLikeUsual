import apiClient from './apiClient';
import { fetchMockDocuments, deleteMockDocument, uploadMockDocument } from './mockData';
import type { RAGDocument } from '../types';

export const documentsService = {
  listDocuments: async (): Promise<RAGDocument[]> => {
    if (import.meta.env.VITE_USE_MOCK === 'true') {
      return fetchMockDocuments();
    }
    return apiClient.get('/documents');
  },

  uploadDocument: async (file: File): Promise<RAGDocument> => {
    if (import.meta.env.VITE_USE_MOCK === 'true') {
      return uploadMockDocument(file);
    }

    const formData = new FormData();
    formData.append('file', file);

    return apiClient.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  deleteDocument: async (id: string): Promise<string> => {
    if (import.meta.env.VITE_USE_MOCK === 'true') {
      return deleteMockDocument(id);
    }

    return apiClient.delete(`/documents/${id}`);
  },
};
