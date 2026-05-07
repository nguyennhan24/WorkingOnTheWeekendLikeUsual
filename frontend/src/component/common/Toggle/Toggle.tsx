"use client"

import React from "react"
import * as TogglePrimitive from "@radix-ui/react-toggle"
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group"
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

// 1. Hàm gộp class nội bộ
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// 2. Định nghĩa Focus Ring (Hiệu ứng viền khi dùng bàn phím)
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2";

// 3. Style chung cho Toggle (Đã đổi sang màu Slate cho đồng bộ)
const toggleStyles = [
  "group inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium shadow-sm transition-all duration-200 ease-in-out",
  "border-slate-200 bg-white text-slate-700",
  "hover:bg-slate-50",
  "disabled:pointer-events-none disabled:text-slate-400 disabled:opacity-50",
  "data-[state=on]:bg-slate-100 data-[state=on]:text-slate-900 data-[state=on]:border-slate-300",
  focusRing,
]

// 4. Component: Nút Toggle đơn (Bật/Tắt)
const Toggle = React.forwardRef<
  React.ElementRef<typeof TogglePrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TogglePrimitive.Root>
>(({ className, ...props }, ref) => (
  <TogglePrimitive.Root
    ref={ref}
    className={cn(toggleStyles, className)}
    {...props}
  />
))
Toggle.displayName = TogglePrimitive.Root.displayName

// 5. Component: Nhóm Toggle (Bọc bên ngoài)
const ToggleGroup = React.forwardRef<
  React.ElementRef<typeof ToggleGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root>
>(({ className, children, ...props }, ref) => (
  <ToggleGroupPrimitive.Root
    ref={ref}
    className={cn("flex items-center gap-1 flex-nowrap", className)}
    {...props}
  >
    {children}
  </ToggleGroupPrimitive.Root>
))
ToggleGroup.displayName = ToggleGroupPrimitive.Root.displayName

// 6. Component: Từng nút con trong Nhóm
const ToggleGroupItem = React.forwardRef<
  React.ElementRef<typeof ToggleGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <ToggleGroupPrimitive.Item
    ref={ref}
    className={cn(toggleStyles, className)}
    {...props}
  >
    {children}
  </ToggleGroupPrimitive.Item>
))
ToggleGroupItem.displayName = ToggleGroupPrimitive.Item.displayName

export { Toggle, ToggleGroup, ToggleGroupItem }