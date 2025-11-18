"use client";

import { Toaster } from "sonner";

export function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      expand={false}
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "rounded-[16px] border border-white/20 bg-white/95 backdrop-blur-xl shadow-[0_15px_45px_rgba(15,23,42,0.2)]",
          title: "text-sm font-semibold text-slate-900",
          description: "text-sm text-slate-600",
          actionButton:
            "bg-gradient-to-r from-[#0A84FF] to-[#5AC8FA] text-white rounded-[12px]",
          cancelButton: "bg-slate-100 text-slate-900 rounded-[12px]",
          closeButton:
            "bg-white border-slate-200 hover:bg-slate-50 rounded-full",
        },
      }}
    />
  );
}
