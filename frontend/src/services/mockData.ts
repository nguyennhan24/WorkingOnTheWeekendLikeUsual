// src/services/mockData.ts
import type { ChatMessage, ChatThread, RAGDocument, User } from '../types';

const currentDate = new Date().toISOString().split('T')[0];

export const mockDocuments: RAGDocument[] = [
  {
    id: '1',
    name: 'Báo cáo tài chính Q4_2025.pdf',
    description: 'Tổng hợp báo cáo tài chính, doanh thu và dòng tiền cho quý 4 của dự án RAG-Anything.',
    sourceUrl: 'https://example.com/reports/q4-2025',
    size: '2.4 MB',
    status: 'completed',
    uploadDate: '2026-04-20',
    category: 'Finance',
    sections: [
      {
        title: 'Tổng quan tài chính',
        summary: 'Phân tích doanh thu, lợi nhuận và chi phí trong quý.',
        blocks: [
          {
            type: 'text',
            text: 'Doanh thu thuần đạt 18.6 tỷ VND, tăng 22% so với cùng kỳ năm trước. Lợi nhuận gộp đạt 6.8 tỷ VND.'
          },
          {
            type: 'table',
            table: {
              headers: ['Khoản mục', 'Quý 4/2025', 'Quý 4/2024', 'Tăng/Giảm'],
              rows: [
                ['Doanh thu thuần', '18.6 tỷ', '15.3 tỷ', '+21.6%'],
                ['Lợi nhuận gộp', '6.8 tỷ', '5.1 tỷ', '+33.3%'],
                ['Chi phí vận hành', '4.4 tỷ', '3.9 tỷ', '+12.8%'],
              ],
            },
          },
          {
            type: 'image',
            imageUrl: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=800&q=80',
            alt: 'Biểu đồ tài chính quý 4'
          },
        ],
      },
    ],
  },
  {
    id: '2',
    name: 'Quy trình kiểm thử SecBERT.docx',
    description: 'Tài liệu mô tả quy trình kiểm thử hệ thống SecBERT và các tiêu chí bảo mật.',
    sourceUrl: 'https://example.com/docs/secbert-test-plan',
    size: '1.1 MB',
    status: 'processing',
    uploadDate: '2026-04-22',
    category: 'Security',
    sections: [
      {
        title: 'Mục tiêu kiểm thử',
        summary: 'Đảm bảo hệ thống SecBERT xử lý chính xác các luồng dữ liệu và giảm nhiễu tấn công.',
        blocks: [
          {
            type: 'text',
            text: 'Kiểm thử bao gồm đánh giá đầu vào, xử lý ngôn ngữ tự nhiên, và đảm bảo an toàn mô hình trước injection.'
          },
          {
            type: 'table',
            table: {
              headers: ['Loại kiểm thử', 'Mục đích', 'Kết quả mong đợi'],
              rows: [
                ['Unit test', 'Kiểm tra chức năng nhỏ', 'Pass 100%'],
                ['Integration test', 'Kiểm tra kết nối hệ thống', 'Không lỗi'],
                ['Security test', 'Phát hiện lỗ hổng', 'Không có lỗ hổng nghiêm trọng'],
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: '3',
    name: 'Sơ đồ hệ thống RAG.png',
    description: 'Sơ đồ kiến trúc tổng thể của hệ thống RAG và luồng dữ liệu.',
    sourceUrl: 'https://example.com/assets/rag-architecture',
    size: '5.8 MB',
    status: 'error',
    uploadDate: '2026-04-23',
    category: 'Architecture',
    sections: [
      {
        title: 'Kiến trúc tổng quan',
        summary: 'Sơ đồ trình bày các thành phần RAG và luồng dữ liệu từ lưu trữ đến AI Assistant.',
        blocks: [
          {
            type: 'image',
            imageUrl: 'https://images.unsplash.com/photo-1581091870625-8760b6f30078?auto=format&fit=crop&w=800&q=80',
            alt: 'Sơ đồ hệ thống'
          },
          {
            type: 'text',
            text: 'Dữ liệu được lưu tại Object Storage, đánh chỉ mục bởi VectorDB, và truy vấn bởi mô-đun RAG khi người dùng đặt câu hỏi.'
          },
        ],
      },
    ],
  },
];

const mockChatThreads: ChatThread[] = [
  {
    id: 'thread-1',
    title: 'Phân tích báo cáo tài chính',
    updatedAt: '2026-04-23T09:20:00.000Z',
    messages: [
      {
        id: 'msg-1',
        role: 'user',
        content: 'Cho tôi biết doanh thu Q4 năm 2025 là bao nhiêu?',
        createdAt: '2026-04-23T09:17:00.000Z',
      },
      {
        id: 'msg-2',
        role: 'assistant',
        content: 'Doanh thu thuần Q4/2025 đạt 18.6 tỷ VND, tăng 21.6% so với cùng kỳ.',
        createdAt: '2026-04-23T09:18:00.000Z',
      },
    ],
  },
  {
    id: 'thread-2',
    title: 'Kiểm thử SecBERT',
    updatedAt: '2026-04-22T14:08:00.000Z',
    messages: [
      {
        id: 'msg-3',
        role: 'user',
        content: 'Mô tả các bước kiểm thử bảo mật cho SecBERT.',
        createdAt: '2026-04-22T14:00:00.000Z',
      },
      {
        id: 'msg-4',
        role: 'assistant',
        content: 'Quy trình bao gồm unit test, integration test và xét nghiệm lỗ hổng injection.',
        createdAt: '2026-04-22T14:02:00.000Z',
      },
    ],
  },
];

export const fetchMockDocuments = (): Promise<RAGDocument[]> =>
  new Promise((resolve) => {
    setTimeout(() => resolve(mockDocuments), 1200);
  });

export const fetchMockChatThreads = (): Promise<ChatThread[]> =>
  new Promise((resolve) => {
    setTimeout(() => resolve(mockChatThreads), 900);
  });

export const fetchMockChatHistory = (sessionId: string): Promise<ChatMessage[]> =>
  new Promise((resolve) => {
    const thread = mockChatThreads.find((item) => item.id === sessionId) || mockChatThreads[0];
    setTimeout(() => resolve(thread.messages), 1000);
  });

export const sendMockChatMessage = (sessionId: string, content: string): Promise<ChatMessage> =>
  new Promise((resolve) => {
    const thread = mockChatThreads.find((item) => item.id === sessionId) || mockChatThreads[0];
    const userMessage: ChatMessage = {
      id: `msg-${Math.random().toString(36).slice(2, 10)}`,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
    };
    const assistantMessage: ChatMessage = {
      id: `msg-${Math.random().toString(36).slice(2, 10)}`,
      role: 'assistant',
      content: `Dựa trên dữ liệu RAG, tôi gợi ý: ${content}. Đây là kết quả phân tích của hệ thống.`,
      createdAt: new Date().toISOString(),
    };

    thread.messages.push(userMessage, assistantMessage);
    thread.updatedAt = new Date().toISOString();

    setTimeout(() => resolve(assistantMessage), 1200);
  });

export const deleteMockDocument = (id: string): Promise<string> =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < 0.1) {
        reject(new Error('Lỗi mạng, không thể xóa!'));
        return;
      }

      const index = mockDocuments.findIndex((doc) => doc.id === id);
      if (index > -1) mockDocuments.splice(index, 1);
      resolve('Xóa thành công');
    }, 1000);
  });

export const uploadMockDocument = (file: File): Promise<RAGDocument> =>
  new Promise((resolve) => {
    setTimeout(() => {
      const newDoc: RAGDocument = {
        id: Math.random().toString(36).substring(2, 10),
        name: file.name,
        description: 'Tài liệu mới được tải lên để đánh chỉ mục và tạo vector.',
        size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        status: 'processing',
        uploadDate: currentDate,
        category: 'Uploaded',
      };
      mockDocuments.push(newDoc);
      resolve(newDoc);
    }, 1800);
  });

export const mockLoginAPI = async (email: string, password: string): Promise<{ token: string; user: User }> =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      if (email === 'trungbucac@uet.edu.vn' && password === 'trunglmm') {
        resolve({
          token: 'eyJhbGciOiJIUzI1NiIsIn...fake_token_nhin_cho_nguy_hiem',
          user: { id: 'u1', name: 'Dũng Nguyễn', email, role: 'admin' },
        });
      } else {
        reject(new Error('Sai email hoặc mật khẩu!'));
      }
    }, 1000);
  });
