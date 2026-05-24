import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { 
  ArrowLeft, 
  Database, 
  FileText, 
  Globe, 
  CheckCircle2, 
  CircleDashed, 
  Plus, 
  File, 
  X,
  ChevronDown,
  Cpu,
  Copy,
  Check,
  ArrowDown
} from 'lucide-react';
import { chatService } from '../../services/chatService';
import apiClient from '../../services/apiClient';

export type Role = 'user' | 'assistant';

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  hasTools?: boolean;
  isMarkdown?: boolean;
  sources?: Array<{filename: string; page: string | number; score: number}>;
}

export default function ChatWindow() {
  const navigate = useNavigate();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [streamingSources, setStreamingSources] = useState<Array<{filename: string; page: string | number; score: number}>>([]);
  const [streamingMessageId, setStreamingMessageId] = useState<string>('');
  
  const [availableModels, setAvailableModels] = useState<Record<string, string[]>>({});
  const [selectedModel, setSelectedModel] = useState<string>('gemini-2.5-flash');
  const [selectedProvider, setSelectedProvider] = useState<string>('gemini');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  
  const location = useLocation();
  const urlId = new URLSearchParams(location.search).get('id');
  const [sessionId] = useState(urlId || crypto.randomUUID());
 
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const handleCopy = (id: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedMessageId(id);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
    setShowScrollButton(!isNearBottom);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, streamingContent]);

  useEffect(() => {
    async function init() {
      // 1. Fetch chat history
      try {
        const history = await chatService.fetchChatHistory(sessionId);
        const mappedHistory: Message[] = history.map((item) => ({
          id: item.id,
          role: item.role,
          content: item.content,
          timestamp: new Date(item.createdAt).getTime() || Date.now(),
          isMarkdown: item.isMarkdown ?? true,
        }));
        setMessages(mappedHistory);
      } catch (err) {
        console.error('Không thể tải lịch sử chat:', err);
      }
      
      // 2. Fetch available models and user preferences
      try {
        const [modelsData, prefsData] = await Promise.all([
          apiClient.get('/models/available') as Promise<Record<string, string[]>>,
          apiClient.get('/users/preferences/llm').catch(() => null) as Promise<{provider: string, model: string} | null>
        ]);
        
        setAvailableModels(modelsData);
        
        if (prefsData && prefsData.model) {
          setSelectedModel(prefsData.model);
          setSelectedProvider(prefsData.provider || 'gemini');
        }
      } catch(err) {
        console.error('Lỗi khi lấy thông tin model:', err);
      }
    }

    init();
  }, [sessionId]);

  const handleSelectModel = async (provider: string, model: string) => {
    setSelectedProvider(provider);
    setSelectedModel(model);
    setIsDropdownOpen(false);
    try {
      await apiClient.post('/users/preferences/llm', { provider, model });
    } catch(err) {
      console.error("Không thể lưu cấu hình LLM", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const newUserMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: inputValue.trim(),
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, newUserMsg]);
    setInputValue('');
    setIsLoading(true);
    setStreamingContent('');
    
    const assistantMsgId = crypto.randomUUID();
    setStreamingMessageId(assistantMsgId);

    // Xử lý Custom Instructions và Tone
    const customInstructions = localStorage.getItem('custom_instructions');
    const aiTone = localStorage.getItem('ai_tone');
    let promptToSend = newUserMsg.content;
    
    if (customInstructions || aiTone) {
      promptToSend += `\n\n--- \n[System Directive cho AI - KHÔNG hiển thị ra màn hình]: `;
      if (customInstructions) promptToSend += `Hãy tuân thủ các quy tắc sau: ${customInstructions}. `;
      if (aiTone) {
        if (aiTone === 'ngắn') promptToSend += `Hãy trả lời thật ngắn gọn, súc tích. `;
        if (aiTone === 'chi') promptToSend += `Hãy trả lời thật chi tiết, cặn kẽ và chuyên sâu. `;
      }
    }

    try {
      await chatService.streamChatMessage(
        sessionId,
        promptToSend,
        (token) => {
          setStreamingContent((prev) => prev + token);
        },
        (sources) => {
          setStreamingSources((prev) => [...prev, ...sources]);
        },
        (fullMessage) => {
          const assistantMsg: Message = {
            id: assistantMsgId,
            role: 'assistant',
            content: fullMessage,
            timestamp: Date.now(),
            isMarkdown: true,
            sources: streamingSources.length > 0 ? streamingSources : undefined,
          };
          setMessages((prev) => [...prev, assistantMsg]);
          setStreamingContent('');
          setStreamingSources([]);
          setStreamingMessageId('');
          setIsLoading(false);
        },
        (error) => {
          console.error('Streaming error:', error);
          const errorMsg: Message = {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: `Có lỗi khi gửi yêu cầu: ${error}. Vui lòng thử lại.`,
            timestamp: Date.now(),
            isMarkdown: false,
          };
          setMessages((prev) => [...prev, errorMsg]);
          setStreamingContent('');
          setStreamingSources([]);
          setStreamingMessageId('');
          setIsLoading(false);
        }
      );
    } catch (error) {
      console.error('Lỗi khi gửi câu hỏi:', error);
      const errorMsg: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Có lỗi khi gửi yêu cầu. Vui lòng thử lại.',
        timestamp: Date.now(),
        isMarkdown: false,
      };
      setMessages((prev) => [...prev, errorMsg]);
      setStreamingContent('');
      setStreamingSources([]);
      setStreamingMessageId('');
      setIsLoading(false);
    }
  };

  const renderMessageContent = (msg: Message) => {
    if (msg.isMarkdown && msg.role === 'assistant') {
      return (
        <div className="prose prose-invert max-w-none text-sm">
          <ReactMarkdown
            components={{
              p: ({ children }) => <p className="text-zinc-300 mb-2">{children}</p>,
              h1: ({ children }) => <h1 className="text-lg font-bold text-zinc-900 dark:text-white mb-2">{children}</h1>,
              h2: ({ children }) => <h2 className="text-base font-bold text-zinc-900 dark:text-white mb-2">{children}</h2>,
              h3: ({ children }) => <h3 className="text-sm font-bold text-zinc-900 dark:text-white mb-2">{children}</h3>,
              ul: ({ children }) => <ul className="list-disc list-inside text-zinc-300 mb-2">{children}</ul>,
              ol: ({ children }) => <ol className="list-decimal list-inside text-zinc-300 mb-2">{children}</ol>,
              li: ({ children }) => <li className="mb-1">{children}</li>,
              blockquote: ({ children }) => <blockquote className="border-l-4 border-blue-500 pl-3 italic text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 mb-2">{children}</blockquote>,
              code: ({ children, inline }) => 
                inline ? (
                  <code className="bg-zinc-200 dark:bg-zinc-800 text-orange-400 px-1.5 py-0.5 rounded text-xs font-mono">{children}</code>
                ) : (
                  <pre className="bg-zinc-100 dark:bg-zinc-900 text-orange-400 p-3 rounded-md text-xs font-mono overflow-x-auto mb-2">
                    <code>{children}</code>
                  </pre>
                ),
              a: ({ href, children }) => <a href={href} className="text-blue-400 hover:text-blue-300 underline">{children}</a>,
              strong: ({ children }) => <strong className="font-bold text-zinc-900 dark:text-white">{children}</strong>,
              em: ({ children }) => <em className="italic text-zinc-300">{children}</em>,
              table: ({ children }) => <table className="border-collapse border border-zinc-700 mb-2">{children}</table>,
              thead: ({ children }) => <thead className="bg-zinc-200 dark:bg-zinc-800">{children}</thead>,
              tbody: ({ children }) => <tbody>{children}</tbody>,
              tr: ({ children }) => <tr className="border border-zinc-700">{children}</tr>,
              th: ({ children }) => <th className="border border-zinc-700 px-2 py-1 text-left">{children}</th>,
              td: ({ children }) => <td className="border border-zinc-700 px-2 py-1">{children}</td>,
            }}
          >
            {msg.content}
          </ReactMarkdown>
        </div>
      );
    }

    return (
      <div className={`text-sm leading-relaxed whitespace-pre-wrap ${
        msg.role === 'user' 
          ? 'text-zinc-900 dark:text-white' 
          : 'text-zinc-300'
      }`}>
        {msg.content}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full max-h-[85vh] w-full max-w-4xl mx-auto bg-white dark:bg-[#0a0a0a] text-zinc-100 rounded-2xl border border-black/10 dark:border-white/10 shadow-2xl relative overflow-hidden mt-6">
      
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-black/5 dark:border-white/5 bg-white dark:bg-[#0a0a0a] shrink-0 z-10 relative">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')} className="text-zinc-600 dark:text-zinc-500 hover:text-zinc-900 dark:text-white transition-colors">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
             <h2 className="font-semibold text-sm">AI Knowledge Assistant</h2>
          </div>
        </div>
        
        <div className="flex items-center gap-4 relative">
          {/* Model Selector */}
          <div className="relative">
            <button 
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-900 border border-black/10 dark:border-white/10 rounded-lg text-xs font-medium hover:bg-zinc-200 dark:bg-zinc-800 transition-colors"
            >
              <Cpu className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-500 dark:text-zinc-400" />
              <span>{selectedModel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-500 ml-1" />
            </button>
            
            {isDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-zinc-100 dark:bg-[#111] border border-black/10 dark:border-white/10 rounded-xl shadow-2xl overflow-hidden z-50">
                <div className="px-3 py-2 border-b border-black/5 dark:border-white/5 bg-black/50">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-600 dark:text-zinc-500">Models</span>
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {Object.entries(availableModels).map(([provider, models]) => (
                    <div key={provider}>
                      {models.map(model => (
                        <button
                          key={model}
                          onClick={() => handleSelectModel(provider, model)}
                          className="w-full text-left px-4 py-2.5 text-xs text-zinc-300 hover:bg-black/5 dark:hover:bg-white/5 hover:text-zinc-900 dark:text-white transition-colors flex items-center justify-between group"
                        >
                          <span className="truncate pr-2">{model}</span>
                          {selectedModel === model && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <div className="text-xs text-emerald-500 flex items-center gap-1.5 font-mono">
            <CheckCircle2 className="h-3.5 w-3.5" />
            RAG Engine Ready
          </div>
        </div>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-hidden relative flex flex-col">
        <div 
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-custom"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-zinc-600 text-sm space-y-4">
              <Database className="h-12 w-12 opacity-20" />
              <p>Hệ thống đã sẵn sàng. Hãy đặt câu hỏi về tài liệu của bạn.</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              
              return (
                <div 
                  key={msg.id} 
                  className={`flex w-full animate-in fade-in duration-500 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex flex-col space-y-2 max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
                    
                    <div className="text-xs font-semibold text-zinc-600 dark:text-zinc-500 uppercase tracking-wider">
                      {isUser ? 'You' : 'AI Assistant'}
                    </div>
                    
                    {/* Tool UI của AI (chỉ hiện bên trái) */}
                    {!isUser && msg.hasTools && (
                      <div className="my-2 space-y-1 bg-zinc-100 dark:bg-[#111] p-2 rounded-xl border border-black/5 dark:border-white/5 w-full">
                         <div className="flex items-center gap-3 p-3 text-sm text-zinc-600 dark:text-zinc-500 dark:text-zinc-400">
                            <div className="p-1.5 bg-blue-500/10 text-blue-400 rounded-md"><Database className="h-4 w-4" /></div>
                            <span>Searching Knowledge Base...</span>
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 ml-auto" />
                         </div>
                      </div>
                    )}

                    {/* Nội dung Text */}
                    <div className={`text-sm leading-relaxed ${
                      isUser 
                        ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-white px-5 py-3 rounded-2xl rounded-tr-sm shadow-sm whitespace-pre-wrap' 
                        : ''
                    } group/msg relative w-full`}>
                      {renderMessageContent(msg)}
                      {/* Nguồn trích dẫn (Badges) */}
                      {!isUser && msg.sources && msg.sources.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-black/5 dark:border-white/5">
                          {msg.sources.map((src, idx) => (
                            <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-100 dark:bg-[#111] border border-black/10 dark:border-white/10 rounded-md text-[11px] text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 cursor-default hover:border-black/20 dark:border-white/20 hover:text-zinc-300 transition-colors" title={`Độ tin cậy: ${src.score}`}>
                              <FileText className="w-3 h-3 text-blue-400" />
                              <span className="truncate max-w-[150px]">{src.filename}</span>
                              <span className="bg-white/10 px-1 rounded text-[10px]">Trang {src.page}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {!isUser && (
                        <div className="flex justify-start mt-2 opacity-0 group-hover/msg:opacity-100 transition-opacity">
                          <button 
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-500 hover:text-zinc-300 transition-colors p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5"
                          >
                            {copiedMessageId === msg.id ? (
                              <><Check className="w-3.5 h-3.5 text-emerald-500" /> <span className="text-emerald-500 font-medium">Đã sao chép</span></>
                            ) : (
                              <><Copy className="w-3.5 h-3.5" /> <span>Sao chép</span></>
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              );
            })
          )}
        
        {/* Streaming Content */}
        {isLoading && streamingContent && (
          <div className="flex w-full justify-start">
            <div className="flex flex-col space-y-2 items-start max-w-[85%]">
               <div className="text-xs font-semibold text-zinc-600 dark:text-zinc-500 uppercase tracking-wider">AI Assistant</div>
               <div className="prose prose-invert max-w-none text-sm">
                 <ReactMarkdown
                   components={{
                     p: ({ children }) => <p className="text-zinc-300 mb-2">{children}</p>,
                     h1: ({ children }) => <h1 className="text-lg font-bold text-zinc-900 dark:text-white mb-2">{children}</h1>,
                     h2: ({ children }) => <h2 className="text-base font-bold text-zinc-900 dark:text-white mb-2">{children}</h2>,
                     h3: ({ children }) => <h3 className="text-sm font-bold text-zinc-900 dark:text-white mb-2">{children}</h3>,
                     ul: ({ children }) => <ul className="list-disc list-inside text-zinc-300 mb-2">{children}</ul>,
                     ol: ({ children }) => <ol className="list-decimal list-inside text-zinc-300 mb-2">{children}</ol>,
                     li: ({ children }) => <li className="mb-1">{children}</li>,
                     code: ({ children, inline }) => 
                       inline ? (
                         <code className="bg-zinc-200 dark:bg-zinc-800 text-orange-400 px-1.5 py-0.5 rounded text-xs font-mono">{children}</code>
                       ) : (
                         <pre className="bg-zinc-100 dark:bg-zinc-900 text-orange-400 p-3 rounded-md text-xs font-mono overflow-x-auto mb-2">
                           <code>{children}</code>
                         </pre>
                       ),
                   }}
                 >
                   {streamingContent}
                 </ReactMarkdown>
               </div>
               {streamingSources.length > 0 && (
                 <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-black/5 dark:border-white/5 w-full">
                   {streamingSources.map((src, idx) => (
                     <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-100 dark:bg-[#111] border border-black/10 dark:border-white/10 rounded-md text-[11px] text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 cursor-default hover:border-black/20 dark:border-white/20 hover:text-zinc-300 transition-colors" title={`Độ tin cậy: ${src.score}`}>
                       <FileText className="w-3 h-3 text-blue-400" />
                       <span className="truncate max-w-[150px]">{src.filename}</span>
                       <span className="bg-white/10 px-1 rounded text-[10px]">Trang {src.page}</span>
                     </div>
                   ))}
                 </div>
               )}
            </div>
          </div>
        )}
        
        {/* Loading State của AI (khi chưa có streaming content) */}
        {isLoading && !streamingContent && (
          <div className="flex w-full justify-start">
            <div className="flex flex-col space-y-2 items-start">
               <div className="text-xs font-semibold text-zinc-600 dark:text-zinc-500 uppercase tracking-wider">AI Assistant</div>
               <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-500">
                 <CircleDashed className="h-4 w-4 animate-spin" />
                 <span className="text-sm animate-pulse">Đang truy xuất dữ liệu...</span>
               </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
        </div>
        
        {/* Scroll to bottom button */}
        {showScrollButton && (
          <button
            onClick={scrollToBottom}
            className="absolute bottom-6 right-1/2 translate-x-1/2 p-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 border border-black/10 dark:border-white/10 text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:text-white hover:bg-zinc-700 shadow-xl transition-all z-20 animate-in fade-in zoom-in"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white dark:bg-[#0a0a0a] border-t border-black/5 dark:border-white/5 shrink-0">
        <form onSubmit={handleSubmit} className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Nhập tin nhắn..."
              disabled={isLoading}
              className="w-full bg-zinc-100 dark:bg-[#111] border border-black/10 dark:border-white/10 text-zinc-900 dark:text-white rounded-xl pl-4 pr-12 py-3.5 focus:outline-none focus:ring-1 focus:ring-zinc-600 placeholder-zinc-600 text-sm"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 bg-white text-black hover:bg-zinc-300 rounded-md transition-colors disabled:opacity-30"
            >
              <ArrowLeft className="h-4 w-4 rotate-90" />
            </button>
          </div>
        </form>
      </div>

      <style>{`
        .scrollbar-custom::-webkit-scrollbar { width: 6px; }
        .scrollbar-custom::-webkit-scrollbar-track { background: transparent; }
        .scrollbar-custom::-webkit-scrollbar-thumb { background: transparent; border-radius: 10px; }
        .scrollbar-custom:hover::-webkit-scrollbar-thumb { background: #27272a; }
        .scrollbar-custom::-webkit-scrollbar-thumb:hover { background: #3f3f46; }
      `}</style>
    </div>
  );
}