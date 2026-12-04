import { Link } from "@tanstack/react-router";
import { DollarSign, MapPin } from "lucide-react";

/** Viagem e Contas, as abas de baixo do app (1.3). No site ficam no topo. */
export function AbasViagem({ id, atual }: { id: string; atual: "viagem" | "contas" }) {
  const base = "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-5 font-bold sm:flex-none";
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
    </nav>
  );
}
