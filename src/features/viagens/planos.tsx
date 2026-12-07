import { Link } from "@tanstack/react-router";
import { Check, CreditCard, Sparkles } from "lucide-react";
import { Aviso } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { mensagemErro } from "@/lib/api";
import { descreverCartao } from "@/lib/cartao";
import { passouDoLimite } from "@/lib/planos";
import type { CartaoSalvo } from "@/lib/tipos";

/**
 * O erro de uma ação. Se for o limite do Gratuito (`limite_do_plano`), mostra a mensagem da API
 * com "Ver planos" (o plano da viagem, ou a Assinatura quando não tem viagem). Igual ao app.
 */
export function ErroOuPlano({ erro, viagemId }: { erro: unknown; viagemId?: string }) {
  if (!erro) return null;
  if (!passouDoLimite(erro)) return <Aviso>{mensagemErro(erro)}</Aviso>;
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-3xl bg-sol-claro p-5">
      <p className="flex items-center gap-3 font-semibold">
        <Sparkles aria-hidden className="size-5 shrink-0" /> {mensagemErro(erro)}
      </p>
      <Button asChild variant="grafite" className="self-start">
        {viagemId ? (
          <Link to="/viagens/$id/plano" params={{ id: viagemId }}>
            Ver planos
          </Link>
        ) : (
          <Link to="/assinatura">Ver planos</Link>
        )}
      </Button>
    </div>
  );
}

/** Escolha de um cartão salvo (o principal vem marcado). */
export function EscolherCartao({ cartoes, valor, aoMudar }: { cartoes: CartaoSalvo[]; valor: string | null; aoMudar: (id: string) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="sr-only">Cartão</legend>
      {cartoes.map((c) => {
        const nome = descreverCartao(c);
        return (
          <label
            key={c.id}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl border-2 border-borda bg-white p-4 has-checked:border-piscina has-checked:bg-piscina-claro has-focus-visible:outline-3 has-focus-visible:outline-link"
          >
            <input type="radio" className="sr-only" name="cartao" checked={c.id === valor} onChange={() => aoMudar(c.id)} aria-label={nome} />
            <CreditCard aria-hidden className="size-6 shrink-0" />
            <span className="flex-1">
              <span className="block font-semibold">{nome}</span>
              <span className="block text-sm text-texto-3">{[c.validade ? `Vence ${c.validade}` : null, c.principal ? "Principal" : null].filter(Boolean).join(" · ")}</span>
            </span>
            {c.id === valor ? <Check aria-hidden className="size-5 text-tinta-piscina" /> : null}
          </label>
        );
      })}
    </fieldset>
  );
}

/** Uma linha "Pessoas: 3 de 8" com a barrinha de quanto já foi usado. */
export function Uso({ rotulo, usado, limite }: { rotulo: string; usado: number; limite: number | null }) {
  const parte = limite ? Math.min(usado / limite, 1) : 0;
  return (
    <div className="flex flex-col gap-1.5" aria-label={`${rotulo}: ${limite === null ? `${usado}, sem limite` : `${usado} de ${limite}`}`}>
      <p className="flex justify-between gap-2 text-sm">
        <span>{rotulo}</span>
        <span className="font-semibold">{limite === null ? `${usado} · sem limite` : `${usado} de ${limite}`}</span>
      </p>
      {limite !== null ? (
        <div className="h-2 overflow-hidden rounded-full bg-borda">
          <div className={parte >= 1 ? "h-2 rounded-full bg-coral" : "h-2 rounded-full bg-piscina"} style={{ width: `${parte * 100}%` }} />
        </div>
      ) : null}
    </div>
  );
}
