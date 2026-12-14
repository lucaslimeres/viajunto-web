import { cn } from "@/lib/utils";

/**
 * O rastro de voo da identidade 2.2: a linha pontilhada que leva até o destino. Decorativo.
 * `cor` é qualquer cor do Tailwind em `text-*` (a linha usa `currentColor`).
 */
export function Rastro({ className, caminho = "onda" }: { className?: string; caminho?: "onda" | "subida" | "queda" }) {
  const d = {
    // Da esquerda para a direita, ondulando até o fim.
    onda: "M4 52 C 40 52, 52 30, 84 34 S 124 50, 150 30 S 188 6, 196 4",
    // De baixo para cima, como o rastro que sai da andorinha.
    subida: "M10 196 C 40 170, 90 160, 96 120 S 40 70, 70 40 S 120 10, 150 4",
    // De cima para baixo, como no topo do manual.
    queda: "M60 4 C 40 40, 90 60, 96 100 S 40 150, 10 196",
  }[caminho];
  const caixa = caminho === "onda" ? "0 0 200 56" : "0 0 160 200";
  return (
    <svg viewBox={caixa} fill="none" aria-hidden className={cn("pointer-events-none", className)}>
      <path d={d} stroke="currentColor" strokeWidth={5} strokeLinecap="round" strokeDasharray="10 12" />
    </svg>
  );
}
