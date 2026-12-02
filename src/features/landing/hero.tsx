import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section id="topo" className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-8 pb-20 sm:px-6 md:grid-cols-[1.2fr_1fr] md:pt-12">
      <div className="flex min-w-0 flex-col items-start gap-6">
        <span className="rounded-full bg-[#FFE9A8] px-4 py-2 text-sm font-bold text-[#6B4E00]">Feito para viagem de amigos</span>
        <h1 className="font-display text-[44px] sm:text-6xl lg:text-[76px]">A viagem do grupo, num lugar só.</h1>
        <p className="max-w-xl text-lg leading-relaxed text-texto-2 sm:text-xl">
          Organize casa, carros e mercado, divida as contas sem briga, crie desafios e votações e transforme as fotos de todo
          mundo num vídeo pronto para o Reels.
        </p>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button asChild tamanho="grande">
            <Link to="/" hash="lista">
              Criar minha viagem grátis <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button asChild variant="contorno" tamanho="grande">
            <Link to="/" hash="como-funciona">
              Ver como funciona
            </Link>
          </Button>
        </div>
        <p className="text-sm text-texto-3">Seus amigos entram pelo link do WhatsApp, sem instalar nada.</p>
      </div>
      <div className="flex justify-center">
        <CelularExemplo />
      </div>
    </section>
  );
}

/** Illustrative phone with the trip home screen (sample data from the prototype). */
function CelularExemplo() {
  return (
    <div className="w-[300px] max-w-full rounded-[44px] bg-noite p-3.5" role="img" aria-label="Exemplo do app: viagem Casa em Ilhabela, saldo de R$ 84,50 a pagar via Pix e uma votação aberta">
      <div className="flex flex-col gap-3.5 rounded-[32px] bg-areia px-[18px] py-[22px]" aria-hidden>
        <span className="text-xs font-bold text-texto-3">CARNAVAL 2027 · 6 A 10 FEV</span>
        <span className="font-display text-[26px] leading-[1.05]">Casa em Ilhabela</span>
        <div className="flex items-center justify-between rounded-[18px] bg-white p-3.5">
          <span className="text-[13px] text-texto-3">Você deve</span>
          <span className="text-xl font-extrabold text-link">R$ 84,50</span>
        </div>
        <div className="rounded-[18px] bg-piscina p-3.5 text-sm font-bold text-tinta-piscina">Pagar via Pix para Ana</div>
        <div className="flex flex-col gap-1.5 rounded-[18px] bg-sol p-3.5">
          <span className="text-xs font-bold text-[#5C4400]">VOTAÇÃO ABERTA</span>
          <span className="text-[15px] font-bold">Quem foi o mais proativo?</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <div className="h-[60px] rounded-xl bg-[#FFB8A6]" />
          <div className="h-[60px] rounded-xl bg-[#9FE0DC]" />
          <div className="h-[60px] rounded-xl bg-[#FFE29A]" />
        </div>
      </div>
    </div>
  );
}
