export interface RAGConfig {
  extractTable: boolean;
  extractImages: boolean;
  parseFormula: boolean;
}

export type DocumentStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface Document {
  id: string;
  name: string;
  size: number;
  uploadDate: string;
  status: DocumentStatus;
  progress?: number; 
}

