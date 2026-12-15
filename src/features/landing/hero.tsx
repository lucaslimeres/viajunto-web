import { Link } from "@tanstack/react-router";
import { BedDouble, Bus, CalendarDays, ImagePlus, MapPin, Route, ShoppingCart, Sparkles, Trophy, Users, Wallet } from "lucide-react";
import { Simbolo } from "@/components/logo";
import { Rastro } from "@/components/rastro";
import { Button } from "@/components/ui/button";
import { BotoesLojas } from "./lojas";

/** Primeira dobra: a galera viajando, a promessa direta, o app em uso e onde baixar. */
export function Hero() {
  return (
    <section id="topo" className="mx-auto max-w-6xl px-4 pt-2 pb-10 sm:px-6">
      <div className="relative overflow-hidden rounded-[36px] bg-noite text-areia">
        <div className="relative z-10 grid items-center gap-10 px-6 pt-10 pb-0 sm:px-10 md:grid-cols-[1.15fr_1fr] md:gap-6 md:py-14 lg:px-14">
          <div className="flex min-w-0 flex-col items-start gap-6">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-sol">
              <Users className="size-4" strokeWidth={2.4} aria-hidden />
              Viagem em grupo
            </span>
            <h1 className="font-display text-[42px] text-areia sm:text-6xl lg:text-[60px]">
              A viagem da galera <span className="text-sol">num app só.</span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-lavanda">
              Destino, casa, carros, roteiro, lista de compras, contas divididas e acerto no Pix. E ainda desafios, votações e as fotos do grupo.
            </p>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
              <BotoesLojas />
              <Button asChild variant="contornoClaro">
                <Link to="/entrar">Usar no navegador</Link>
              </Button>
            </div>
            <p className="text-sm text-lavanda">Grátis para até 5 pessoas.</p>
          </div>
          {/* No celular, a andorinha vem em cima e o aparelho embaixo, sem um cobrir o outro. */}
          <div className="relative flex flex-col items-end md:min-h-[520px] md:flex-row md:items-center md:justify-end">
            <Simbolo
              versao="negativo"
              className="relative -ml-2 h-auto w-[58%] max-w-[260px] self-start md:absolute md:top-[14%] md:-left-12 md:ml-0 md:w-[58%] md:max-w-[330px]"
            />
            <Rastro caminho="queda" className="absolute bottom-0 left-[4%] h-40 w-32 text-sol md:bottom-[6%] md:left-0 md:h-48 md:w-40" />
            <CelularExemplo />
          </div>
        </div>
      </div>
    </section>
  );
}

/** O celular com a tela da viagem do app (dados de exemplo do protótipo). */
function CelularExemplo() {
  return (
    <div
      className="relative z-10 w-[204px] translate-y-6 sm:w-[236px] rounded-[36px] border-[6px] border-[#2C2547] bg-areia shadow-[0_24px_60px_rgba(0,0,0,0.35)] md:translate-y-0"
      role="img"
      aria-label="Exemplo do app: a viagem Carnaval 2027 em Ilhabela, faltando 57 dias, com o Passe Galera e os atalhos de acomodação, locomoção, roteiro e compras"
    >
      <div className="flex flex-col gap-2.5 overflow-hidden rounded-[30px] px-3 pt-4 text-grafite" aria-hidden>
        <div className="relative flex flex-col gap-1.5 overflow-hidden rounded-2xl bg-coral p-3 text-tinta-coral">
          <span className="w-fit rounded-full bg-areia px-2 py-0.5 text-[9px] font-bold">Faltam 57 dias</span>
          <span className="font-display text-[19px]">Carnaval 2027</span>
          <span className="flex items-center gap-1 text-[9px] font-semibold">
            <MapPin className="size-2.5" strokeWidth={2.6} /> Ilhabela, SP
          </span>
          <span className="flex items-center gap-1 text-[9px] font-semibold">
            <CalendarDays className="size-2.5" strokeWidth={2.6} /> 6 a 10 de fev
          </span>
          <Rastro className="absolute right-6 bottom-3 w-16 text-tinta-coral/70" />
          <MapPin className="absolute top-3 right-3 size-4 fill-tinta-coral text-coral" strokeWidth={2} />
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-piscina bg-piscina-claro p-2 text-tinta-piscina">
          <Sparkles className="size-3.5 shrink-0" strokeWidth={2.4} />
          <div className="flex flex-col">
            <span className="text-[9px] font-bold">Passe Galera</span>
            <span className="text-[8px]">Sem limite de pessoas e o resto liberado.</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { t: "Acomodação", d: "Check-in, Wi-Fi e regras", i: BedDouble },
            { t: "Locomoção", d: "Passagens e carros", i: Bus },
            { t: "Roteiro", d: "O que rola em cada dia", i: Route },
            { t: "Compras", d: "A lista do grupo", i: ShoppingCart },
          ].map(({ t, d, i: Icone }) => (
            <div key={t} className="flex flex-col gap-0.5 rounded-xl border border-borda bg-white p-2">
              <Icone className="size-3 text-coral" strokeWidth={2.4} />
              <span className="text-[9px] font-bold">{t}</span>
              <span className="text-[8px] leading-tight text-texto-3">{d}</span>
            </div>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-4 border-t border-borda py-2 text-[8px] font-semibold text-texto-3">
          {[
            { t: "Viagem", i: MapPin, ativo: true },
            { t: "Contas", i: Wallet },
            { t: "Desafios", i: Trophy },
            { t: "Galeria", i: ImagePlus },
          ].map(({ t, i: Icone, ativo }) => (
            <span key={t} className={`flex flex-col items-center gap-0.5 ${ativo ? "text-link" : ""}`}>
              <Icone className="size-3" strokeWidth={2.4} />
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
