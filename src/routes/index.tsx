import { createFileRoute } from "@tanstack/react-router";
import { Contato } from "@/features/landing/contato";
import { Hero } from "@/features/landing/hero";
import { FuncoesEPlanos } from "@/features/landing/planos";
import { ComoFunciona, Duvidas, Recursos } from "@/features/landing/secoes";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function LandingPage() {
  return (
    <main>
      <Hero />
      <Recursos />
      <ComoFunciona />
      <FuncoesEPlanos />
      <Duvidas />
      <Contato />
    </main>
  );
}
