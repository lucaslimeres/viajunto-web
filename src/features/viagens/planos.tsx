import { Link } from "@tanstack/react-router";
import { Check, ChevronRight, Clock, CreditCard, Lock, Plus, Sparkles } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Aviso } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { mensagemErro } from "@/lib/api";
import { descreverCartao } from "@/lib/cartao";
import { useViagens } from "@/lib/consultas";
import { reais } from "@/lib/dinheiro";
import { passouDoLimite, podeComprarPasse, SOBRE_O_PLANO, vantagens, viagensParaPasse } from "@/lib/planos";
import { cn } from "@/lib/utils";
import type { Assinatura, CartaoSalvo, Catalogo, Passe } from "@/lib/tipos";

/**
 * O erro de uma ação. Se for o limite do Gratuito (`limite_do_plano`), mostra a mensagem da API
 * com "Ver planos" (o plano da viagem, ou os planos quando não tem viagem). Igual ao app.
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
          <Link to="/pagamento">Ver planos</Link>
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

type Tom = { caixa: string; apoio: string };
const TONS: Record<"gratuito" | Passe | "assinatura", Tom> = {
  gratuito: { caixa: "border-borda bg-areia text-grafite", apoio: "text-texto-3" },
  viagem: { caixa: "border-borda bg-white text-grafite", apoio: "text-texto-3" },
  galera: { caixa: "border-coral bg-coral text-tinta-coral", apoio: "text-tinta-coral" },
  assinatura: { caixa: "border-noite bg-noite text-areia", apoio: "text-lavanda" },
};

/**
 * Os quatro planos, como na landing: Gratuito, os dois Passes (uma viagem, pagamento único no
 * Pix ou no cartão) e a Assinatura (mensal ou anual, para todas as viagens). O Passe pede a viagem. Igual ao app.
 * Sem a chave da Pagar.me (`chavePublica`), a compra ainda não abriu: nada de botão que não leva a lugar nenhum.
 */
export function VitrineDePlanos({ catalogo, assinatura }: { catalogo: Catalogo; assinatura: Assinatura | null }) {
  const [escolhendo, setEscolhendo] = useState<Passe | null>(null);
  const anual = catalogo.assinaturas.find((a) => a.plano === "anual");
  const mensal = catalogo.assinaturas.find((a) => a.plano === "mensal");
  const vende = !!catalogo.chavePublica;
  return (
    <>
      {vende ? null : <CompraFechada />}
      <ul className="grid gap-4 sm:grid-cols-2">
        <CartaoPlano tom={TONS.gratuito} rotulo="Para começar" nome={catalogo.gratuito.nome} preco="R$ 0" sobre={SOBRE_O_PLANO.gratuito} itens={vantagens(catalogo.gratuito.limites).slice(0, 4)} />
        {catalogo.passes.map((p) => (
          <CartaoPlano key={p.passe} tom={TONS[p.passe]} rotulo={p.passe === "galera" ? "Mais escolhido" : "Por viagem"} nome={p.nome} preco={reais(p.valor)} periodo="por viagem" sobre={SOBRE_O_PLANO[p.passe]} itens={vantagens(p.limites).slice(0, 4)}>
            {!vende ? null : escolhendo === p.passe ? (
              <EscolherViagem passe={p.passe} tom={TONS[p.passe]} />
            ) : (
              <Button variant="grafite" onClick={() => setEscolhendo(p.passe)}>
                Comprar o {p.nome}
              </Button>
            )}
          </CartaoPlano>
        ))}
        <CartaoPlano
          tom={TONS.assinatura}
          rotulo="Quem viaja muito"
          nome="Assinatura"
          preco={anual ? reais(anual.valor) : ""}
          periodo="por ano"
          sobre={`${mensal ? `Ou ${reais(mensal.valor)} por mês. ` : ""}${SOBRE_O_PLANO.assinatura}`}
          itens={["Passe Galera em todas as suas viagens", "Quantas viagens quiser ao mesmo tempo"]}
        >
          {vende || assinatura ? (
            <Button asChild>
              <Link to="/assinatura">{assinatura ? "Ver minha Assinatura" : "Assinar"}</Link>
            </Button>
          ) : null}
        </CartaoPlano>
      </ul>
    </>
  );
}

/** Criada para o Passe: o convite fica fechado até ele ser pago. Igual ao app. */
export function EsperandoPasse() {
  return (
    <p role="status" className="flex items-start gap-3 rounded-3xl bg-sol-claro p-5 text-grafite">
      <Lock aria-hidden className="mt-0.5 size-5 shrink-0" />
      <span>
        <span className="block font-bold">Essa viagem está esperando o Passe</span>
        O convite abre assim que ele for pago. Ou assine para criar quantas viagens quiser.
      </span>
    </p>
  );
}

/** A compra ainda não abriu (sem a chave da Pagar.me na API). Igual ao app. */
export function CompraFechada() {
  return (
    <div role="status" className="flex items-start gap-3 rounded-3xl border border-borda bg-white p-5">
      <Clock aria-hidden className="mt-0.5 size-5 shrink-0 text-texto-3" />
      <p>
        <span className="block font-bold">A compra dos planos abre em breve</span>
        <span className="text-texto-2">Ainda não dá para pagar por aqui. Enquanto isso, tudo segue no Gratuito, sem cobrar nada.</span>
      </p>
    </div>
  );
}

function CartaoPlano({ tom, rotulo, nome, preco, periodo, sobre, itens, children }: { tom: Tom; rotulo: string; nome: string; preco: string; periodo?: string; sobre: string; itens: string[]; children?: ReactNode }) {
  return (
    <li aria-label={`${nome}, ${preco}${periodo ? ` ${periodo}` : ""}`} className={cn("flex flex-col gap-3 rounded-[28px] border p-6", tom.caixa)}>
      <p className="text-xs font-bold tracking-wider uppercase">{rotulo}</p>
      <h3 className="font-display text-2xl">{nome}</h3>
      <p>
        <span className="font-display text-4xl">{preco}</span>
        {periodo ? ` ${periodo}` : null}
      </p>
      <p className={cn("text-sm", tom.apoio)}>{sobre}</p>
      <ul className="flex flex-col gap-2 text-[15px]">
        {itens.map((i) => (
          <li key={i} className="flex gap-2">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={2.6} />
            {i}
          </li>
        ))}
      </ul>
      {children ? <div className="mt-auto flex flex-col gap-2 pt-2">{children}</div> : null}
    </li>
  );
}

/** Para qual viagem é o Passe: abre o plano dela com o Passe já escolhido, ou cria uma nova para ele. */
function EscolherViagem({ passe, tom }: { passe: Passe; tom: Tom }) {
  const viagens = useViagens();
  const lista = viagensParaPasse(viagens.data ?? []).filter((v) => podeComprarPasse(v.plano, passe));
  if (!viagens.data) return <p>Carregando suas viagens…</p>;
  const criar = (
    <Button asChild variant={lista.length ? "contorno" : "grafite"}>
      <Link to="/viagens/nova" search={{ passe }}>
        <Plus aria-hidden /> Criar nova viagem
      </Link>
    </Button>
  );
  if (!lista.length)
    return (
      <>
        <p>O Passe é para uma viagem. Crie a viagem e já libere ela.</p>
        {criar}
      </>
    );
  return (
    <>
      <p className={cn("font-bold", tom.apoio)}>Para qual viagem?</p>
      {lista.map((v) => (
        <Link
          key={v.id}
          to="/viagens/$id/plano"
          params={{ id: v.id }}
          search={{ passe }}
          aria-label={`Passe para ${v.nome}`}
          className="flex min-h-11 items-center gap-2 rounded-2xl bg-white px-4 py-2 font-semibold text-grafite hover:bg-areia"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="min-w-0 [overflow-wrap:anywhere]">{v.nome}</span>
            {v.plano?.plano === "viagem" ? (
              <span className="text-sm font-normal text-texto-3">Já tem o Passe Viagem: paga só a diferença</span>
            ) : null}
          </span>
          <ChevronRight aria-hidden className="size-5 text-texto-3" />
        </Link>
      ))}
      {criar}
    </>
  );
}
