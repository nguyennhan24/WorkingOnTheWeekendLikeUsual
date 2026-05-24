import React from "react"
import { Eye, EyeOff, Search } from "lucide-react" // Đổi sang dùng Lucide Icon cho đồng bộ với Button
import { tv, type VariantProps } from "tailwind-variants"
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

// 1. Hàm gộp class (chống lỗi import)
function cx(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// 2. Gộp các hiệu ứng của Tremor thẳng vào đây
const focusInput = [
  "focus:ring-2",
  "focus:ring-blue-500",
  "focus:border-blue-500",
  "focus:outline-none",
];

const focusRing = [
  "outline-none",
  "focus-visible:ring-2",
  "focus-visible:ring-blue-500",
  "focus-visible:ring-offset-2",
];

const hasErrorInput = [
  "ring-2",
  "ring-red-200",
  "border-red-500",
  "focus:ring-red-500",
  "focus:border-red-500",
];

// 3. Định nghĩa Style (Giữ nguyên của Tremor)
const inputStyles = tv({
  base: [
    "relative block w-full appearance-none rounded-md border px-3 py-2 text-sm shadow-sm transition-all duration-200",
    "border-gray-300 text-gray-900 bg-white placeholder-gray-400",
    "disabled:border-gray-300 disabled:bg-gray-100 disabled:text-zinc-600 dark:text-zinc-500 dark:text-gray-400 disabled:cursor-not-allowed",
    ...focusInput,
    "[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden",
  ],
  variants: {
    hasError: {
      true: hasErrorInput,
    },
    enableStepper: {
      false: "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
    },
  },
})

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement>, VariantProps<typeof inputStyles> {
  inputClassName?: string
}

// 4. Component Chính
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, inputClassName, hasError, enableStepper = true, type, ...props }, forwardedRef) => {
    const [typeState, setTypeState] = React.useState(type)

    const isPassword = type === "password"
    const isSearch = type === "search"

    return (
      <div className={cx("relative w-full", className)}>
        <input
          ref={forwardedRef}
          type={isPassword ? typeState : type}
          className={cx(
            inputStyles({ hasError, enableStepper }),
            {
              "pl-10": isSearch,   // Dịch chữ sang phải nếu có icon kính lúp
              "pr-10": isPassword, // Dịch chữ sang trái nếu có con mắt
            },
            inputClassName,
          )}
          {...props}
        />
        
        {/* Kính lúp cho ô Search */}
        {isSearch && (
          <div className="pointer-events-none absolute bottom-0 left-3 flex h-full items-center justify-center text-zinc-600 dark:text-zinc-500 dark:text-gray-400">
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
        )}
        
        {/* Nút con mắt cho Password */}
        {isPassword && (
          <div className="absolute bottom-0 right-0 flex h-full items-center justify-center px-3">
            <button
              aria-label="Change password visibility"
              className={cx("h-fit w-fit rounded-sm text-zinc-600 dark:text-zinc-500 dark:text-gray-400 hover:text-gray-600 transition-all", ...focusRing)}
              type="button"
              onClick={() => setTypeState(typeState === "password" ? "text" : "password")}
            >
              <span className="sr-only">{typeState === "password" ? "Show password" : "Hide password"}</span>
              {typeState === "password" ? (
                <Eye aria-hidden="true" className="h-4 w-4 shrink-0" />
              ) : (
                <EyeOff aria-hidden="true" className="h-4 w-4 shrink-0" />
              )}
            </button>
          </div>
        )}
      </div>
    )
  },
)

Input.displayName = "Input"