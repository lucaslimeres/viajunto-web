import { createFileRoute } from "@tanstack/react-router";
import { Contato } from "@/features/landing/contato";
import { Hero } from "@/features/landing/hero";
import { Planos } from "@/features/landing/planos";
import { ComoFunciona, Destaques, Dor, Recursos } from "@/features/landing/secoes";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function LandingPage() {
  return (
    <main>
      <Hero />
      <Dor />
      <Recursos />
      <ComoFunciona />
      <Destaques />
      <Planos />
      <Contato />
    </main>
  );
}
