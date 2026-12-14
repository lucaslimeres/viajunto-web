import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { PLANOS, type Plano } from "@/lib/planos";
import { cn } from "@/lib/utils";
import { BotoesLojas } from "./lojas";
import { Secao } from "./secoes";

/** Planos: um cartão por plano, com o preço em destaque e tudo o que ele inclui. */
export function Planos() {
  return (
    <Secao id="planos" titulo="Planos" subtitulo="Comece de graça. Pague por viagem e divida com a galera, ou assine se você viaja muito.">
      <ul className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PLANOS.map((p) => (
          <CartaoPlano key={p.id} plano={p} />
        ))}
      </ul>
      <p className="max-w-3xl text-sm leading-relaxed text-texto-3">
        No app, o pagamento é pela App Store ou pelo Google Play; no site, no Pix ou no cartão. O Passe se compra dentro da viagem e qualquer pessoa do grupo
        pode pagar: dá para lançar como despesa e dividir com a galera. A Assinatura dá para cancelar quando quiser.
      </p>
      <Chamada />
    </Secao>
  );
}

function CartaoPlano({ plano: p }: { plano: Plano }) {
  const destaque = !!p.destaque;
  return (
    <li className={cn("relative flex flex-col gap-5 rounded-[28px] border p-7", destaque ? "border-piscina bg-piscina text-tinta-piscina lg:-my-3 lg:py-10" : "border-borda bg-white")}>
      {destaque ? <span className="absolute -top-3.5 left-7 rounded-full bg-noite px-3 py-1.5 text-xs font-bold text-areia">{p.rotulo}</span> : null}
      <div className="flex flex-col gap-1">
        {destaque ? null : <span className="rotulo text-texto-3">{p.rotulo}</span>}
        <h3 className="font-titulo text-2xl font-bold tracking-[-0.02em]">{p.nome}</h3>
      </div>
      <p className="flex flex-wrap items-baseline gap-x-1.5">
        <span className="font-display text-[44px]">{p.preco}</span>
        {p.periodo ? <span className={cn("text-[15px] font-semibold", destaque ? "" : "text-texto-3")}>{p.periodo}</span> : null}
      </p>
      <p className={cn("text-[15px] leading-snug font-semibold", destaque ? "" : "text-texto-2")}>{p.nota}</p>
      <ul className={cn("flex flex-col gap-2.5 border-t pt-5 text-[15px]", destaque ? "border-tinta-piscina/20" : "border-borda")}>
        {p.itens.map((item) => (
          <li key={item} className="flex gap-2.5">
            <Check className={cn("mt-0.5 size-4 shrink-0", destaque ? "" : "text-piscina")} strokeWidth={3} aria-hidden />
            {item}
          </li>
        ))}
      </ul>
    </li>
  );
}

/** "Organizou? Manda o link no grupo." O botão "Baixar o app" do cabeçalho traz até aqui. */
function Chamada() {
  return (
    <div id="baixar" className="flex scroll-mt-4 flex-col gap-5 rounded-[28px] bg-coral p-7 text-tinta-coral sm:p-9 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-col gap-1">
        <p className="font-titulo text-[28px] leading-tight font-bold tracking-[-0.02em]">Organizou? Manda o link no grupo.</p>
        <p className="font-semibold">Comece de graça. Bora?</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <BotoesLojas variant="noite" />
        <Link to="/entrar" className="inline-flex min-h-11 items-center justify-center px-2 font-bold whitespace-nowrap underline underline-offset-4">
          Ou crie pelo navegador
        </Link>
      </div>
    </div>
  );
}
