import React from 'react';

export default function SubscriptionPage() {
  return (
    // Container bao ngoài cùng, căn giữa toàn bộ nội dung
    <div className="flex h-full w-full items-center justify-center p-6">
      
      {/* 1. Outer Card (Khối bao ngoài cùng có màu đen tuyền) */}
      <div className="w-full max-w-5xl rounded-2xl border border-black/5 dark:border-white/5 bg-[#0b0b0c] p-2 shadow-2xl">
        
        {/* 2. Inner Card (Khối xám nổi lên chứa nội dung chính) */}
        <div className="flex flex-col items-start justify-between rounded-xl border border-black/5 dark:border-white/5 bg-[#18181b] p-8 md:flex-row md:items-center lg:p-12">
          
          {/* Phần bên trái: Badge và Tên gói */}
          <div className="space-y-5">
            {/* Badge CURRENT PLAN */}
            <span className=" rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-widest text-zinc-300 uppercase">
              Current Plan
            </span>
            
            <div className="space-y-1.5">
              <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white md:text-4xl">
                Unlimited Plan
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-500 dark:text-zinc-400 font-medium">
                You are currently on Unlimited Plan.
              </p>
            </div>
          </div>

          {/* Phần bên phải: Giá tiền và Nút thao tác */}
          <div className="mt-8 flex flex-col items-start space-y-5 md:mt-0 md:items-end">
            <div className="text-3xl font-bold text-zinc-900 dark:text-white md:text-4xl">
              $5<span className="text-lg font-medium text-zinc-600 dark:text-zinc-500 dark:text-zinc-400">/month</span>
            </div>
            
            <button className="rounded-lg bg-white px-6 py-3 text-sm font-bold text-black transition-all hover:bg-zinc-200 active:scale-95">
              Manage your Subscription
            </button>
          </div>
          
        </div>

        {/* 3. Footer Text (Nằm ngoài Inner Card nhưng trong Outer Card) */}
        <div className="p-6 text-center text-xs font-medium text-zinc-600 dark:text-zinc-500">
          Got a question regarding your subscription? Chat with us via{' '}
          <a 
            href="mailto:hello@horizon-ui.com" 
            className="font-bold text-zinc-900 dark:text-white hover:underline transition-colors"
          >
            nguyennhan100624@gmail.com(SCAM)
          </a>
        </div>
        
      </div>
      
    </div>
  );
}