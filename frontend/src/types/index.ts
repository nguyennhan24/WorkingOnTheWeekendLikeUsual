// src/types/index.ts

export interface RAGContentBlock {
  type: 'text' | 'image' | 'table';
  text?: string;
  imageUrl?: string;
  alt?: string;
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export interface RAGDocumentSection {
  title: string;
  summary: string;
  blocks: RAGContentBlock[];
}

export interface RAGDocument {
  id: string;
  name: string;
  description?: string;
  sourceUrl?: string;
  size: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'error';
  uploadDate: string;
  category?: string;
  sections?: RAGDocumentSection[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  usedRag?: boolean;
  attachments?: RAGContentBlock[];
  isMarkdown?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ChatResponse {
  answer: string;
  sources: string[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
  };
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
}

export interface DocumentUploadResult {
  id: string;
  name: string;
  size: string;
  status: 'processing' | 'completed' | 'error';
  uploadDate: string;
  category?: string;
}
