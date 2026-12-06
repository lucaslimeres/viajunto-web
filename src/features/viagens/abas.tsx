import { Link } from "@tanstack/react-router";
import { DollarSign, Image, MapPin, Trophy } from "lucide-react";

/** Viagem, Contas (1.3), Desafios (1.6) e Galeria (1.7), as abas de baixo do app. No site ficam no topo. */
export function AbasViagem({ id, atual }: { id: string; atual: "viagem" | "contas" | "desafios" | "galeria" }) {
  // Com quatro abas, no celular estreito o ícone some para o nome caber.
  const base = "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[15px] font-bold sm:flex-none sm:gap-2 sm:px-5 sm:text-base";
  const marcada = `${base} bg-grafite text-areia`;
  const livre = `${base} border border-borda-forte bg-white text-grafite hover:border-grafite`;
  return (
    <nav aria-label="Seções da viagem" className="mb-6 flex gap-2">
      <Link to="/viagens/$id" params={{ id }} aria-current={atual === "viagem" ? "page" : undefined} className={atual === "viagem" ? marcada : livre}>
        <MapPin aria-hidden className="hidden size-5 min-[440px]:block" /> Viagem
      </Link>
      <Link to="/viagens/$id/contas" params={{ id }} aria-current={atual === "contas" ? "page" : undefined} className={atual === "contas" ? marcada : livre}>
        <DollarSign aria-hidden className="hidden size-5 min-[440px]:block" /> Contas
      </Link>
      <Link to="/viagens/$id/desafios" params={{ id }} aria-current={atual === "desafios" ? "page" : undefined} className={atual === "desafios" ? marcada : livre}>
        <Trophy aria-hidden className="hidden size-5 min-[440px]:block" /> Desafios
      </Link>
      <Link to="/viagens/$id/galeria" params={{ id }} aria-current={atual === "galeria" ? "page" : undefined} className={atual === "galeria" ? marcada : livre}>
        <Image aria-hidden className="hidden size-5 min-[440px]:block" /> Galeria
      </Link>
    </nav>
  );
}
