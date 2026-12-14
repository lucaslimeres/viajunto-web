import { createFileRoute } from "@tanstack/react-router";
import { Contato } from "@/features/landing/contato";
import { Hero } from "@/features/landing/hero";
import { Planos } from "@/features/landing/planos";
import { ComoFunciona, Duvidas, Funcoes, Recursos } from "@/features/landing/secoes";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function LandingPage() {
  return (
    <main>
      <Hero />
      <Recursos />
      <ComoFunciona />
      <Funcoes />
      <Planos />
      <Duvidas />
      <Contato />
    </main>
  );
}
