import React from "react"
import { tv, type VariantProps } from "tailwind-variants"
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

// 1. Hàm gộp class nội bộ (Chống lỗi đỏ)
function cx(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// 2. Hệ thống màu sắc chuẩn hóa
const progressBarVariants = tv({
  slots: {
    background: "",
    bar: "",
  },
  variants: {
    variant: {
      default: {
        background: "bg-slate-100",
        bar: "bg-slate-900", // Tông màu chủ đạo của dự án
      },
      neutral: {
        background: "bg-slate-200",
        bar: "bg-slate-500",
      },
      warning: {
        background: "bg-amber-100",
        bar: "bg-amber-500",
      },
      error: {
        background: "bg-red-100",
        bar: "bg-red-500",
      },
      success: {
        background: "bg-emerald-100",
        bar: "bg-emerald-500",
      },
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

export interface ProgressBarProps
  extends React.HTMLProps<HTMLDivElement>,
    VariantProps<typeof progressBarVariants> {
  value?: number
  max?: number
  showAnimation?: boolean
  label?: string
}

// 3. Component Chính
export const ProgressBar = React.forwardRef<HTMLDivElement, ProgressBarProps>(
  (
    {
      value = 0,
      max = 100,
      label,
      showAnimation = true, // Đã bật mặc định cho mượt
      variant,
      className,
      ...props
    }: ProgressBarProps,
    forwardedRef,
  ) => {
    // Đảm bảo thanh chạy không bao giờ lố quá 100% hoặc tụt dưới 0%
    const safeValue = Math.min(max, Math.max(value, 0))
    const { background, bar } = progressBarVariants({ variant })
    
    return (
      <div
        ref={forwardedRef}
        className={cx("flex w-full items-center", className)}
        role="progressbar"
        aria-label="Progress bar"
        aria-valuenow={value}
        aria-valuemax={max}
        {...props}
      >
        {/* Lớp nền xám */}
        <div className={cx("relative flex h-2 w-full items-center rounded-full", background())}>
          {/* Lớp màu chạy */}
          <div
            className={cx(
              "h-full flex-col rounded-full",
              bar(),
              showAnimation && "transform-gpu transition-all duration-500 ease-in-out",
            )}
            style={{
              width: max ? `${(safeValue / max) * 100}%` : `${safeValue}%`,
            }}
          />
        </div>
        
        {/* Nhãn % (Nếu có) */}
        {label ? (
          <span className="ml-3 whitespace-nowrap text-sm font-medium leading-none text-slate-700">
            {label}
          </span>
        ) : null}
      </div>
    )
  },
)

ProgressBar.displayName = "ProgressBar"