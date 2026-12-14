import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// Brand: pill buttons, 44px+ touch targets, dark text on coral (never white).
const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 py-1.5 text-center leading-tight font-bold transition-colors disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primario: "bg-coral text-tinta-coral hover:bg-[#F2583A]",
        // O escuro da marca é o noite (o nome ficou do tempo do grafite).
        grafite: "bg-noite text-areia hover:bg-[#2C2547]",
        noite: "bg-noite text-areia hover:bg-[#2C2547]",
        contornoClaro: "border border-areia/70 bg-transparent text-areia hover:border-areia hover:bg-white/10",
        contorno: "border border-borda-forte bg-white text-grafite hover:border-grafite",
        piscina: "bg-piscina text-tinta-piscina hover:bg-[#19A29D]",
        perigo: "border border-link bg-white text-link hover:bg-coral-claro",
        texto: "px-2 text-link underline-offset-2 hover:underline",
      },
      tamanho: {
        padrao: "min-h-12 text-base",
        grande: "min-h-14 text-[17px]",
        pequeno: "min-h-11 px-5 text-[15px]",
      },
    },
    defaultVariants: { variant: "primario", tamanho: "padrao" },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, tamanho, asChild, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, tamanho }), className)} {...props} />;
}
