import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-semibold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-[#0A84FF] to-[#5AC8FA] text-white shadow-[0_12px_30px_rgba(10,132,255,0.35)] hover:brightness-110",
        destructive: "bg-destructive text-white shadow-[0_10px_25px_rgba(244,63,94,0.35)] hover:bg-destructive/90",
        outline:
          "border border-white/60 bg-transparent text-slate-700 shadow-sm backdrop-blur hover:bg-white/60 hover:text-slate-900",
        secondary:
          "bg-white/80 text-slate-900 shadow-[0_10px_30px_rgba(15,23,42,0.08)] hover:bg-white",
        ghost: "text-slate-600 hover:bg-white/60 hover:text-slate-900",
        link: "text-[#0A84FF] underline-offset-4 hover:underline",
        success:
          "bg-gradient-to-r from-[#32D74B] to-[#30DB5B] text-white shadow-[0_12px_28px_rgba(50,215,75,0.4)] hover:brightness-110",
        warning:
          "bg-gradient-to-r from-[#FFD60A] to-[#FF9F0A] text-slate-900 shadow-[0_10px_26px_rgba(255,159,10,0.35)] hover:brightness-105",
        glass:
          "border border-white/50 bg-white/30 text-slate-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] backdrop-blur hover:bg-white/40",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 px-4 text-xs",
        lg: "h-12 px-7 text-base",
        icon: "h-11 w-11 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
