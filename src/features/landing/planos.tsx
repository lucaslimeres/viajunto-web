import { Link } from "@tanstack/react-router";
import { PLANOS } from "@/lib/planos";
import { cn } from "@/lib/utils";
import { BotoesLojas } from "./lojas";
import { Funcoes } from "./secoes";

/** Funções e planos lado a lado: cartões grandes, ícones de traço e os preços de hoje. */
export function FuncoesEPlanos() {
  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 md:py-20 lg:grid-cols-2 lg:gap-10">
      <div id="funcoes" className="flex scroll-mt-4 flex-col gap-6">
        <h2 className="font-display text-4xl sm:text-[44px]">Funções</h2>
        <Funcoes />
      </div>
      <Planos />
    </section>
  );
}

function Planos() {
  return (
    <div id="planos" className="flex scroll-mt-4 flex-col gap-6">
      <h2 id="planos-titulo" className="font-display text-4xl sm:text-[44px]">
        Planos
      </h2>
      <ul className="flex flex-col gap-3" aria-labelledby="planos-titulo">
        {PLANOS.map((p) => (
          <li key={p.id} className={cn("flex flex-col gap-2 rounded-3xl border p-5", p.destaque ? "border-piscina bg-piscina text-tinta-piscina" : "border-borda bg-white")}>
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-titulo text-xl font-bold tracking-[-0.02em]">{p.nome}</h3>
                {p.destaque ? <span className="rounded-full bg-noite px-2.5 py-1 text-xs font-bold text-areia">{p.rotulo}</span> : null}
              </div>
              <p className="text-right">
                <span className="font-display text-[28px]">{p.preco}</span>
                {p.periodo ? <span className={cn("ml-1 text-sm", p.destaque ? "" : "text-texto-3")}>{p.periodo}</span> : null}
              </p>
            </div>
            <p className={cn("text-[15px] leading-snug", p.destaque ? "" : "text-texto-2")}>{p.nota}</p>
            <p className={cn("text-sm leading-snug", p.destaque ? "" : "text-texto-3")}>{p.itens.join(" · ")}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm leading-relaxed text-texto-3">
        No app, o pagamento é pela App Store ou pelo Google Play; no site, no Pix ou no cartão. O Passe se compra dentro da viagem e qualquer pessoa do grupo
        pode pagar: dá para lançar como despesa e dividir com a galera. A Assinatura dá para cancelar quando quiser.
      </p>
      <Chamada />
    </div>
  );
}

/** "Organizou? Manda o link no grupo." O botão "Baixar o app" do cabeçalho traz até aqui. */
function Chamada() {
  return (
    <div id="baixar" className="mt-auto flex scroll-mt-4 flex-col gap-4 rounded-[28px] bg-coral p-6 text-tinta-coral">
      <div className="flex flex-col gap-1">
        <p className="font-titulo text-2xl leading-tight font-bold tracking-[-0.02em]">Organizou? Manda o link no grupo.</p>
        <p className="text-sm font-semibold">Comece de graça. Bora?</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <BotoesLojas variant="noite" />
        <Link to="/entrar" className="inline-flex min-h-11 items-center justify-center px-2 font-bold underline underline-offset-4">
          Ou crie pelo navegador
        </Link>
      </div>
    </div>
  );
}
