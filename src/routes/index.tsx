import { createFileRoute } from "@tanstack/react-router";
import { ChamadaFinal } from "@/features/landing/chamada-final";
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
      <ChamadaFinal />
    </main>
  );
}
