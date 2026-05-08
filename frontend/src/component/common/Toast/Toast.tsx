import React from "react"
import * as ToastPrimitives from "@radix-ui/react-toast"
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Info,
  Loader2,
} from "lucide-react"
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

// 1. Hàm gộp class nội bộ
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const ToastProvider = ToastPrimitives.Provider
ToastProvider.displayName = "ToastProvider"

// 2. Nơi Toast sẽ xuất hiện (Thường là góc phải bên dưới hoặc trên cùng)
const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Viewport>
>(({ className, ...props }, forwardedRef) => (
  <ToastPrimitives.Viewport
    ref={forwardedRef}
    className={cn(
      "fixed bottom-0 right-0 z-[100] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px] gap-2",
      className,
    )}
    {...props}
  />
))
ToastViewport.displayName = "ToastViewport"

interface ActionProps {
  label: string
  altText: string
  onClick: () => void | Promise<void>
}

export interface ToastProps extends React.ComponentPropsWithoutRef<typeof ToastPrimitives.Root> {
  variant?: "info" | "success" | "warning" | "error" | "loading"
  title?: string
  description?: string
  action?: ActionProps
  disableDismiss?: boolean
}

// 3. Giao diện chính của cái Toast
const Toast = React.forwardRef<React.ElementRef<typeof ToastPrimitives.Root>, ToastProps>(
  ({ className, variant = "info", title, description, action, disableDismiss = false, ...props }, forwardedRef) => {
    
    let Icon: React.ReactNode
    switch (variant) {
      case "success":
        Icon = <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" aria-hidden="true" />
        break
      case "warning":
        Icon = <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" aria-hidden="true" />
        break
      case "error":
        Icon = <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" aria-hidden="true" />
        break
      case "loading":
        Icon = <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-slate-500" aria-hidden="true" />
        break
      default:
        Icon = <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-500" aria-hidden="true" />
        break
    }

    return (
      <ToastPrimitives.Root
        ref={forwardedRef}
        className={cn(
          "group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-md border border-slate-200 bg-white p-4 pr-8 shadow-lg transition-all",
          "data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)] data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:transition-none",
          "data-[state=open]:animate-in data-[state=closed]:animate-out data-[swipe=end]:animate-out data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-top-full data-[state=open]:sm:slide-in-from-bottom-full",
          className,
        )}
        {...props}
      >
        <div className="flex w-full items-start gap-3">
          {Icon}
          <div className="flex flex-col gap-1">
            {title && <ToastPrimitives.Title className="text-sm font-semibold text-slate-900">{title}</ToastPrimitives.Title>}
            {description && <ToastPrimitives.Description className="text-sm text-slate-500">{description}</ToastPrimitives.Description>}
          </div>
        </div>

        {/* Nút Action (ví dụ: Undo, Thử lại) */}
        {action && (
          <ToastPrimitives.Action altText={action.altText} asChild>
            <button
              onClick={(e) => { e.preventDefault(); action.onClick(); }}
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-transparent px-3 text-sm font-medium transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
            >
              {action.label}
            </button>
          </ToastPrimitives.Action>
        )}

        {/* Nút Tắt (Dấu X) */}
        {!disableDismiss && (
          <ToastPrimitives.Close className="absolute right-2 top-2 rounded-md p-1 text-slate-500 opacity-0 transition-opacity hover:text-slate-900 focus:opacity-100 focus:outline-none focus:ring-2 group-hover:opacity-100">
            <XCircle className="h-4 w-4" />
          </ToastPrimitives.Close>
        )}
      </ToastPrimitives.Root>
    )
  },
)
Toast.displayName = "Toast"

export { Toast, ToastProvider, ToastViewport }