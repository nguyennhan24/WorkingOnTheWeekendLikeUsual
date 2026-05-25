import React from 'react';
import { FileSearch, Database, Scissors, Cpu, CheckCircle } from 'lucide-react';

interface PipelineTrackerProps {
  fileName: string;
  progress: number; // Từ 0 đến 100
}

export default function PipelineTracker({ fileName, progress }: PipelineTrackerProps) {
  // Định nghĩa 4 bước của hệ thống RAG
  const steps = [
    { id: 1, name: 'Phân tách PDF', icon: FileSearch, threshold: 25 },
    { id: 2, name: 'Trích xuất', icon: Database, threshold: 50 },
    { id: 3, name: 'Cắt Chunking', icon: Scissors, threshold: 75 },
    { id: 4, name: 'Nhúng Vector', icon: Cpu, threshold: 100 },
  ];

  return (
    <div className="flex flex-col h-full bg-blue-900/10 border border-blue-900/50 rounded-xl p-6 relative overflow-hidden">
      {/* Hiệu ứng nền sáng nhấp nháy nhẹ */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50 animate-pulse"></div>

      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="font-semibold text-blue-400 text-lg">Đang xử lý tài liệu bằng AI</h3>
          <p className="text-zinc-600 dark:text-zinc-500 dark:text-gray-400 text-sm mt-1">Đang đọc: <span className="text-zinc-900 dark:text-white">{fileName}</span></p>
        </div>
        <span className="text-2xl font-bold text-blue-400">{progress}%</span>
      </div>

      {/* Thanh Progress Bar */}
      <div className="w-full bg-gray-800 rounded-full h-2.5 mb-8 overflow-hidden">
        <div 
          className="bg-blue-500 h-2.5 rounded-full transition-all duration-500 ease-out shadow-[0_0_10px_#3b82f6]" 
          style={{ width: `${progress}%` }}
        ></div>
      </div>
      {/* Các bước (Stepper) */}
        
      <div className="grid grid-cols-4 gap-4">

        {steps.map((step) => {
          const Icon = step.icon;
          const isCompleted = progress >= step.threshold;
          const isCurrent = progress >= (step.threshold - 25) && progress < step.threshold;

          return (
            <div key={step.id} className="flex flex-col items-center text-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 transition-colors duration-300
                ${isCompleted ? 'bg-emerald-500/20 text-emerald-400' : 
                  isCurrent ? 'bg-blue-500/20 text-blue-400 ring-2 ring-blue-500/50 animate-pulse' : 
                  'bg-gray-800 text-gray-500'}
              `}>
                {isCompleted ? <CheckCircle className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
              </div>
              <span className={`text-xs font-medium ${isCompleted || isCurrent ? 'text-gray-200' : 'text-gray-600'}`}>
                {step.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}