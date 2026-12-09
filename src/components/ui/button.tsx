import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "btn-reflet inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full font-heading text-base font-bold ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[inset_0_1px_0_hsl(0_0%_100%/0.14),0_12px_26px_-12px_hsl(145_43%_13%/0.55)] hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_hsl(0_0%_100%/0.2),0_18px_34px_-12px_hsl(145_43%_13%/0.62)]",
        gold:
          "bg-accent text-accent-foreground shadow-[inset_0_1px_0_hsl(0_0%_100%/0.5),0_12px_28px_-12px_hsl(42_58%_44%/0.6)] hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_hsl(0_0%_100%/0.6),0_18px_36px_-12px_hsl(42_58%_44%/0.72)]",
        white:
          "bg-white text-primary border border-border shadow-soft hover:-translate-y-0.5 hover:shadow-card",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 hover:-translate-y-0.5",
        outline:
          "border-2 border-border bg-transparent text-primary hover:bg-secondary hover:-translate-y-0.5",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 hover:-translate-y-0.5",
        ghost: "hover:bg-secondary hover:text-primary",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-12 px-7 py-2",
        sm: "h-10 px-5 text-sm",
        lg: "h-14 px-8 text-lg",
        xl: "h-16 px-10 text-xl",
        icon: "h-12 w-12",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
