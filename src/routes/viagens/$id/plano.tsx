import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronRight, Copy, CreditCard, PartyPopper, QrCode, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Pilulas } from "@/features/viagens/contas";
import { CompraFechada, EscolherCartao, EsperandoPasse, Uso } from "@/features/viagens/planos";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useCobranca, useComprarPasse, useCompraPasse, usePlanoDaViagem, usePlanos } from "@/lib/consultas";
import { reais } from "@/lib/dinheiro";
import { CONFERIR_PIX_MS, origemDoPlano, pessoasDoPlano, porMes, vantagens } from "@/lib/planos";
import type { Catalogo, CompraPasse, Passe, PlanoViagem } from "@/lib/tipos";

/** O plano da viagem (2.0): o uso, os Passes e a compra no Pix ou no cartão. Qualquer membro compra. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/plano")({
  // Vindo de "Planos e pagamento", já chega com o Passe escolhido.
  validateSearch: z.object({ passe: z.enum(["viagem", "galera"]).optional().catch(undefined) }),
  component: () => (
    <AreaLogada>
      <TelaPlano />
    </AreaLogada>
  ),
});

const METODOS = [
  { valor: "pix", titulo: "Pix" },
  { valor: "cartao", titulo: "Cartão de crédito" },
] as const;

function TelaPlano() {
  const { id } = Route.useParams();
  const { passe } = Route.useSearch();
  const plano = usePlanoDaViagem(id);
  const catalogo = usePlanos();
  const erro = plano.error ?? catalogo.error;
  return (
    <Pagina>
      <Voltar to="/viagens/$id" params={{ id }} rotulo="Viagem" />
      {erro ? <Aviso>{mensagemErro(erro)}</Aviso> : !plano.data || !catalogo.data ? <Carregando /> : <Conteudo viagemId={id} plano={plano.data} catalogo={catalogo.data} passe={passe} />}
    </Pagina>
  );
}

function Conteudo({ viagemId, plano, catalogo, passe }: { viagemId: string; plano: PlanoViagem; catalogo: Catalogo; passe?: Passe }) {
  const [compraId, setCompraId] = useState<string | null>(plano.compraAguardando?.id ?? null);
  const compra = useCompraPasse(viagemId, compraId, CONFERIR_PIX_MS);
  const atual = compra.data ?? (plano.compraAguardando?.id === compraId ? plano.compraAguardando : null);
  const l = plano.limites;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <Selo tom={plano.origem === "gratuito" ? "areia" : "piscina"}>{origemDoPlano(plano)}</Selo>
        <h1 className="font-display text-4xl leading-tight">{plano.nome}</h1>
      </div>
      {plano.esperandoPasse ? <EsperandoPasse /> : null}
      <section className="flex flex-col gap-4 rounded-3xl border border-borda bg-white p-5">
        <Uso rotulo="Pessoas" usado={plano.uso.membros} limite={pessoasDoPlano(l)} />
        <Uso rotulo="Desafios e votações" usado={plano.uso.desafios} limite={l.desafios} />
        <Uso rotulo="Fotos" usado={plano.uso.fotos} limite={l.fotos} />
        <Uso rotulo="Notas fiscais" usado={plano.uso.notas} limite={l.notas} />
      </section>
      {atual && atual.situacao !== "falhou" ? (
        <Acompanhar compra={atual} aoFechar={() => setCompraId(null)} />
      ) : plano.opcoes.length === 0 ? (
        <p className="text-texto-2">Tudo liberado nessa viagem. Agora é só curtir!</p>
      ) : !catalogo.chavePublica ? (
        <CompraFechada />
      ) : (
        <Comprar viagemId={viagemId} plano={plano} catalogo={catalogo} inicial={passe} aoComprar={(c) => setCompraId(c.id)} />
      )}
      {/* Sem a compra aberta, a Assinatura também não fecha: nada de levar para uma tela sem saída. */}
      {plano.podeAssinar && catalogo.chavePublica && plano.opcoes.length > 0 && !atual ? <OuAssine catalogo={catalogo} /> : null}
    </div>
  );
}

/** Quem organiza e ainda não assina pode liberar esta e as próximas viagens com a Assinatura. Igual ao app. */
function OuAssine({ catalogo }: { catalogo: Catalogo }) {
  const mensal = catalogo.assinaturas.find((a) => a.plano === "mensal");
  const anual = catalogo.assinaturas.find((a) => a.plano === "anual");
  const desde = Math.min(...[mensal?.valor, anual ? porMes(anual.valor, "anual") : undefined].filter((x): x is number => x !== undefined));
  return (
    <Link to="/assinatura" className="flex min-h-11 items-center gap-3 rounded-3xl bg-noite p-5 text-areia hover:opacity-90">
      <Sparkles aria-hidden className="size-6 shrink-0 text-lavanda" />
      <span className="flex flex-1 flex-col gap-0.5">
        <span className="font-bold">Ou assine e libere todas as suas viagens</span>
        <span className="text-sm text-lavanda">
          Esta e as próximas que você organizar, com o Passe Galera{Number.isFinite(desde) ? `, a partir de ${reais(desde)} por mês` : ""}.
        </span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0" />
    </Link>
  );
}

function Comprar({ viagemId, plano, catalogo, inicial, aoComprar }: { viagemId: string; plano: PlanoViagem; catalogo: Catalogo; inicial?: Passe; aoComprar: (c: CompraPasse) => void }) {
  const cobranca = useCobranca();
  const comprar = useComprarPasse(viagemId);
  const [passe, setPasse] = useState<Passe>(plano.opcoes.find((o) => o.passe === inicial)?.passe ?? plano.opcoes[plano.opcoes.length - 1]!.passe);
  const [metodo, setMetodo] = useState<"pix" | "cartao">("pix");
  const cartoes = cobranca.data?.cartoes ?? [];
  const [cartaoId, setCartaoId] = useState<string | null>(null);
  const escolhido = cartaoId && cartoes.some((c) => c.id === cartaoId) ? cartaoId : (cartoes.find((c) => c.principal)?.id ?? null);
  const opcao = plano.opcoes.find((o) => o.passe === passe)!;

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        comprar.mutate({ passe, metodo, cartaoId: metodo === "cartao" ? (escolhido ?? undefined) : undefined }, { onSuccess: aoComprar });
      }}
    >
      <h2 className="text-xl font-bold">Libera mais para a galera</h2>
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Passe</legend>
        {plano.opcoes.map((o) => {
          const limites = catalogo.passes.find((p) => p.passe === o.passe)?.limites;
          return (
            <label key={o.passe} className="flex cursor-pointer flex-col gap-2 rounded-3xl border-2 border-borda bg-white p-5 has-checked:border-piscina has-checked:bg-piscina-claro has-focus-visible:outline-3 has-focus-visible:outline-link">
              <input type="radio" className="sr-only" name="passe" checked={o.passe === passe} onChange={() => setPasse(o.passe)} aria-label={`${o.nome}, ${reais(o.valor)}`} />
              <span className="flex justify-between gap-2 text-lg font-bold">
                <span>{o.nome}</span>
                <span>{reais(o.valor)}</span>
              </span>
              {plano.plano === "viagem" ? <span className="text-sm text-texto-3">Você paga só a diferença do Passe Viagem.</span> : null}
              {(limites ? vantagens(limites).slice(0, 5) : []).map((v) => (
                <span key={v} className="flex items-center gap-2 text-sm">
                  <Check aria-hidden className="size-4 text-tinta-piscina" /> {v}
                </span>
              ))}
            </label>
          );
        })}
      </fieldset>
      <p className="text-sm text-texto-3">Vale para a viagem inteira e para todo mundo dela. Pagamento único.</p>
      <Pilulas rotulo="Como pagar" opcoes={METODOS} valor={metodo} aoMudar={setMetodo} />

      {cobranca.isLoading ? (
        <Carregando />
      ) : !cobranca.data?.cadastro ? (
        <div className="flex flex-col gap-3 rounded-3xl border border-borda bg-white p-5">
          <p>Para pagar, a Pagar.me (quem processa o pagamento) pede seu CPF e celular. Eles não ficam com a gente.</p>
          <Button asChild variant="grafite" className="self-start">
            <Link to="/cobranca">Preencher dados de cobrança</Link>
          </Button>
        </div>
      ) : metodo === "cartao" ? (
        <div className="flex flex-col gap-3">
          {cartoes.length ? <EscolherCartao cartoes={cartoes} valor={escolhido} aoMudar={setCartaoId} /> : <p className="text-texto-2">Nenhum cartão salvo ainda.</p>}
          <Button asChild variant="contorno" className="self-start">
            <Link to="/cartao">
              <CreditCard aria-hidden /> Adicionar cartão
            </Link>
          </Button>
        </div>
      ) : null}

      <Aviso>{comprar.isError ? mensagemErro(comprar.error) : null}</Aviso>
      {cobranca.data?.cadastro ? (
        <Button type="submit" variant="piscina" tamanho="grande" disabled={comprar.isPending || (metodo === "cartao" && !escolhido)}>
          {metodo === "pix" ? <QrCode aria-hidden /> : <CreditCard aria-hidden />} Pagar {reais(opcao.valor)} no {metodo === "pix" ? "Pix" : "cartão"}
        </Button>
      ) : null}
    </form>
  );
}

/** O Pix copia e cola esperando o pagamento, ou a festa quando o Passe foi liberado. */
function Acompanhar({ compra, aoFechar }: { compra: CompraPasse; aoFechar: () => void }) {
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    if (!copiado) return;
    const t = setTimeout(() => setCopiado(false), 2500);
    return () => clearTimeout(t);
  }, [copiado]);

  if (compra.situacao === "paga")
    return (
      <section aria-live="polite" className="flex flex-col gap-3 rounded-3xl border border-piscina bg-piscina-claro p-6 text-tinta-piscina">
        <PartyPopper aria-hidden className="size-8" />
        <h2 className="font-display text-2xl">{compra.nome} liberado!</h2>
        <p>Pagamento confirmado. A galera já ficou sabendo. Bora!</p>
      </section>
    );

  if (compra.situacao === "expirada")
    return (
      <section className="flex flex-col gap-3 rounded-3xl border border-borda bg-white p-5">
        <p className="font-semibold">Esse Pix venceu antes do pagamento.</p>
        <Button variant="grafite" className="self-start" onClick={aoFechar}>
          Gerar outro
        </Button>
      </section>
    );

  return (
    <section className="flex flex-col gap-3 rounded-3xl border border-borda bg-white p-5">
      <h2 className="text-xl font-bold">Pague {reais(compra.valor)} no Pix</h2>
      <p className="text-sm text-texto-2">Copie o código, cole no app do seu banco em “Pix copia e cola” e pague. A gente confere sozinho e libera na hora.</p>
      <p className="rounded-xl bg-areia p-3 text-sm break-all text-texto-3">{compra.pix?.copiaCola}</p>
      <Button
        variant="piscina"
        className="self-start"
        onClick={async () => {
          if (!compra.pix) return;
          await navigator.clipboard.writeText(compra.pix.copiaCola).catch(() => undefined);
          setCopiado(true);
        }}
      >
        {copiado ? <Check aria-hidden /> : <Copy aria-hidden />} {copiado ? "Código copiado" : "Copiar código Pix"}
      </Button>
      {compra.pix?.expiraEm ? (
        <p className="text-sm text-texto-3">Vale até {new Date(compra.pix.expiraEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}. Esperando o pagamento…</p>
      ) : null}
      <Button variant="texto" className="self-start" onClick={aoFechar}>
        Escolher outra forma
      </Button>
    </section>
  );
}
