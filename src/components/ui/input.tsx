import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-14 w-full rounded-full border border-[#D9C7B3] bg-white px-5 text-[17px] text-grafite placeholder:text-texto-3 focus:border-grafite focus:outline-none aria-invalid:border-link",
        className,
      )}
      {...props}
    />
  );
}

export function MensagemErro({ children, id }: { children?: string; id?: string }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-2 text-sm font-semibold text-link">
      {children}
    </p>
  );
}
