import React from "react";
import { Loader2 } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger";
  size?: "default" | "sm" | "lg" | "icon"; // <-- THÊM THUỘC TÍNH SIZE Ở ĐÂY
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "default", isLoading = false, children, disabled, ...props }, ref) => {
    
    const baseStyles = "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50";
    
    const variants = {
      primary: "bg-slate-900 text-zinc-900 dark:text-white hover:bg-slate-800 shadow-sm focus-visible:ring-slate-900",
      secondary: "bg-slate-100 text-slate-900 hover:bg-slate-200 focus-visible:ring-slate-500",
      outline: "border border-slate-200 bg-white hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-slate-500",
      danger: "bg-red-500 text-zinc-900 dark:text-white hover:bg-red-600 shadow-sm focus-visible:ring-red-500",
    };

    // QUY ĐỊNH KÍCH THƯỚC NÚT TẠI ĐÂY
    const sizes = {
      default: "h-10 px-4 py-2",        // Chiều cao 40px, đệm ngang 16px, dọc 8px
      sm: "h-8 rounded-md px-3 text-xs", // Nút nhỏ bé, chữ bé
      lg: "h-12 rounded-md px-8 text-base", // Nút to đùng, chữ to
      icon: "h-10 w-10",                 // Nút hình vuông để chứa riêng Icon
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className, isLoading && "cursor-wait")}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";