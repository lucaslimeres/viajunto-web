import { cn } from "@/lib/utils";

type Versao = "cor" | "negativo";

/** Official horizontal logo (viajunto-contexto, marca/logo). */
export function Logo({ versao = "cor", className }: { versao?: Versao; className?: string }) {
  return <img src={`/marca/horizontal-${versao}.svg`} alt="Viajunto" width={128} height={36} className={cn("h-9 w-auto", className)} />;
}

export function Simbolo({ versao = "cor", className }: { versao?: Versao; className?: string }) {
  return <img src={`/marca/simbolo-${versao}.svg`} alt="" aria-hidden className={cn("h-10 w-auto", className)} />;
}
