import { Link } from "@tanstack/react-router";
import { DollarSign, MapPin, Trophy } from "lucide-react";

/** Viagem, Contas (1.3) e Desafios (1.6), as abas de baixo do app. No site ficam no topo. */
export function AbasViagem({ id, atual }: { id: string; atual: "viagem" | "contas" | "desafios" }) {
  const base = "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-3 font-bold sm:flex-none sm:px-5";
  const marcada = `${base} bg-grafite text-areia`;
  const livre = `${base} border border-borda-forte bg-white text-grafite hover:border-grafite`;
  return (
    <nav aria-label="Seções da viagem" className="mb-6 flex gap-2">
      <Link to="/viagens/$id" params={{ id }} aria-current={atual === "viagem" ? "page" : undefined} className={atual === "viagem" ? marcada : livre}>
        <MapPin aria-hidden className="size-5" /> Viagem
      </Link>
      <Link to="/viagens/$id/contas" params={{ id }} aria-current={atual === "contas" ? "page" : undefined} className={atual === "contas" ? marcada : livre}>
        <DollarSign aria-hidden className="size-5" /> Contas
      </Link>
      <Link to="/viagens/$id/desafios" params={{ id }} aria-current={atual === "desafios" ? "page" : undefined} className={atual === "desafios" ? marcada : livre}>
        <Trophy aria-hidden className="size-5" /> Desafios
      </Link>
    </nav>
  );
}
