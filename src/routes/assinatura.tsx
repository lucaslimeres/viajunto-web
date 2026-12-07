import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, CreditCard } from "lucide-react";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando, Confirmar, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { EscolherCartao } from "@/features/viagens/planos";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useAssinar, useCancelarAssinatura, useCobranca, usePlanos, useTrocarCartaoDaAssinatura } from "@/lib/consultas";
import { reais } from "@/lib/dinheiro";
import { porMes, situacaoDaAssinatura, vantagens } from "@/lib/planos";
import type { Assinatura, Catalogo, Cobranca, PlanoAssinatura } from "@/lib/tipos";

/** A Assinatura (2.0): só no cartão (no Pix, só os Passes). Igual ao app. */
export const Route = createFileRoute("/assinatura")({
  component: () => (
    <AreaLogada>
      <TelaAssinatura />
    </AreaLogada>
  ),
});

const data = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });

function TelaAssinatura() {
  const cobranca = useCobranca();
  const catalogo = usePlanos();
  const erro = cobranca.error ?? catalogo.error;
  const a = cobranca.data?.assinatura;
  return (
    <Pagina>
      <Voltar to="/pagamento" rotulo="Planos e pagamento" />
      {erro ? (
        <Aviso>{mensagemErro(erro)}</Aviso>
      ) : !cobranca.data || !catalogo.data ? (
        <Carregando />
      ) : a && a.situacao !== "cancelada" ? (
        <Gerenciar assinatura={a} cobranca={cobranca.data} />
      ) : (
        <Assinar cobranca={cobranca.data} catalogo={catalogo.data} cancelada={a ?? null} />
      )}
    </Pagina>
  );
}

function Assinar({ cobranca, catalogo, cancelada }: { cobranca: Cobranca; catalogo: Catalogo; cancelada: Assinatura | null }) {
  const assinar = useAssinar();
  const [plano, setPlano] = useState<PlanoAssinatura>("anual");
  const [cartaoId, setCartaoId] = useState<string | null>(null);
  const escolhido = cartaoId ?? cobranca.cartoes.find((c) => c.principal)?.id ?? null;
  const galera = catalogo.passes.find((p) => p.passe === "galera");
  const valor = catalogo.assinaturas.find((x) => x.plano === plano)?.valor ?? 0;

  if (assinar.isSuccess)
    return (
      <section aria-live="polite" className="flex flex-col gap-3 rounded-3xl border border-piscina bg-piscina-claro p-6 text-tinta-piscina">
        <h1 className="font-display text-3xl">Assinatura ativa!</h1>
        <p>Todas as viagens que você organiza já estão com o Passe Galera.</p>
      </section>
    );

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        assinar.mutate({ plano, cartaoId: escolhido ?? undefined });
      }}
    >
      <h1 className="font-display text-4xl leading-tight">Pra quem vive viajando</h1>
      {cancelada ? <p className="text-texto-2">Sua Assinatura foi cancelada e vale até {data(cancelada.valeAte)}.</p> : null}
      <div className="flex flex-col gap-2">
        <p className="font-semibold">Passe Galera em todas as viagens que você organizar, quantas quiser:</p>
        {(galera ? vantagens(galera.limites) : []).map((v) => (
          <p key={v} className="flex items-center gap-2 text-sm">
            <Check aria-hidden className="size-4 text-tinta-piscina" /> {v}
          </p>
        ))}
      </div>
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Plano</legend>
        {catalogo.assinaturas.map((o) => (
          <label key={o.plano} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-3xl border-2 border-borda bg-white p-5 has-checked:border-piscina has-checked:bg-piscina-claro has-focus-visible:outline-3 has-focus-visible:outline-link">
            <input type="radio" className="sr-only" name="plano" checked={o.plano === plano} onChange={() => setPlano(o.plano)} aria-label={`${o.nome}, ${reais(o.valor)}`} />
            <span className="flex-1">
              <span className="block font-bold">{o.plano === "anual" ? "Anual" : "Mensal"}</span>
              <span className="block text-sm text-texto-3">{o.plano === "anual" ? `Sai por ${reais(porMes(o.valor, "anual"))} por mês` : "Cancele quando quiser"}</span>
            </span>
            <span className="font-bold">
              {reais(o.valor)}
              {o.plano === "anual" ? "/ano" : "/mês"}
            </span>
          </label>
        ))}
      </fieldset>

      {!catalogo.chavePublica ? (
        <p className="text-texto-2">A Assinatura abre em breve.</p>
      ) : !cobranca.cadastro ? (
        <Button asChild variant="grafite" className="self-start">
          <Link to="/cobranca">Preencher dados de cobrança</Link>
        </Button>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="font-bold">Cartão (a Assinatura é só no cartão)</p>
          {cobranca.cartoes.length ? <EscolherCartao cartoes={cobranca.cartoes} valor={escolhido} aoMudar={setCartaoId} /> : null}
          <Button asChild variant="contorno" className="self-start">
            <Link to="/cartao">
              <CreditCard aria-hidden /> Adicionar cartão
            </Link>
          </Button>
          <p className="text-sm text-texto-3">A cobrança se renova sozinha. Dá para cancelar aqui a qualquer hora, e o que já foi pago vale até o fim do período.</p>
          <p className="flex flex-wrap justify-center gap-x-6 text-sm">
            <Link to="/termos" className="inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-2 hover:text-link-hover">Termos de uso</Link>
            <Link to="/privacidade" className="inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-2 hover:text-link-hover">Política de privacidade</Link>
          </p>
          <Aviso>{assinar.isError ? mensagemErro(assinar.error) : null}</Aviso>
          <Button type="submit" variant="piscina" tamanho="grande" disabled={assinar.isPending || !escolhido}>
            Assinar por {reais(valor)}
          </Button>
        </div>
      )}
    </form>
  );
}

function Gerenciar({ assinatura: a, cobranca }: { assinatura: Assinatura; cobranca: Cobranca }) {
  // Assinada pelo app: quem cobra e cancela é a loja.
  const daLoja = a.origem === "apple" ? "App Store" : a.origem === "google" ? "Google Play" : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <Selo tom={a.situacao === "ativa" ? "piscina" : "coral"}>{situacaoDaAssinatura(a.situacao)}</Selo>
        <h1 className="font-display text-4xl leading-tight">{a.nome}</h1>
        <p className="text-texto-2">
          {reais(a.valor)} · próxima cobrança em {data(a.valeAte)}
        </p>
        {a.situacao === "atrasada" && !daLoja ? <p className="font-semibold text-link">O último pagamento não passou. Troque o cartão para continuar.</p> : null}
      </div>
      {daLoja ? (
        <p className="rounded-3xl border border-borda bg-white p-5 text-texto-2">
          Sua Assinatura é pelo {daLoja}. Para cancelar ou trocar a forma de pagamento, use as assinaturas da loja no celular.
        </p>
      ) : (
        <PeloCartao assinatura={a} cobranca={cobranca} />
      )}
    </div>
  );
}

/** Assinatura paga no cartão (Pagar.me): trocar o cartão e cancelar. */
function PeloCartao({ assinatura: a, cobranca }: { assinatura: Assinatura; cobranca: Cobranca }) {
  const trocar = useTrocarCartaoDaAssinatura();
  const cancelar = useCancelarAssinatura();
  const [cartaoId, setCartaoId] = useState<string | null>(a.cartaoId);

  return (
    <>
      <section className="flex flex-col gap-3">
        <h2 className="font-bold">Cartão da Assinatura</h2>
        <EscolherCartao cartoes={cobranca.cartoes} valor={cartaoId} aoMudar={setCartaoId} />
        <Button asChild variant="contorno" className="self-start">
          <Link to="/cartao">
            <CreditCard aria-hidden /> Adicionar cartão
          </Link>
        </Button>
        {cartaoId && cartaoId !== a.cartaoId ? (
          <Button variant="piscina" className="self-start" disabled={trocar.isPending} onClick={() => trocar.mutate(cartaoId)}>
            Usar esse cartão
          </Button>
        ) : null}
        <Aviso>{trocar.isError ? mensagemErro(trocar.error) : cancelar.isError ? mensagemErro(cancelar.error) : null}</Aviso>
      </section>
      <div className="flex justify-center">
        <Confirmar
          titulo="Cancelar a Assinatura?"
          texto={`Ela não renova mais, e as suas viagens seguem liberadas até ${data(a.valeAte)}.`}
          confirmar="Cancelar Assinatura"
          aoConfirmar={() => cancelar.mutate(undefined)}
          gatilho={<Button variant="texto">Cancelar Assinatura</Button>}
        />
      </div>
    </>
  );
}
