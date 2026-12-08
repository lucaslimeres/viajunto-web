import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, CreditCard, Receipt, Trash2, UserRound } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando, Confirmar, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { VitrineDePlanos } from "@/features/viagens/planos";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { descreverCartao } from "@/lib/cartao";
import { useCartaoPrincipal, useCobranca, useExcluirCartao, usePlanos } from "@/lib/consultas";

/** Planos e pagamento (2.0): os quatro planos (os Passes pedem a viagem), os cartões salvos e os dados de cobrança. Igual ao app. */
export const Route = createFileRoute("/pagamento")({
  component: () => (
    <AreaLogada>
      <TelaPagamento />
    </AreaLogada>
  ),
});

function TelaPagamento() {
  const cobranca = useCobranca();
  const catalogo = usePlanos();
  const principal = useCartaoPrincipal();
  const excluir = useExcluirCartao();

  return (
    <Pagina>
      <Voltar to="/perfil" rotulo="Seu perfil" />
      <h1 className="font-display mb-6 text-4xl leading-tight">Planos e pagamento</h1>
      {cobranca.isError ? (
        <Aviso>{mensagemErro(cobranca.error)}</Aviso>
      ) : !cobranca.data ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-bold">Planos</h2>
            {catalogo.data ? <VitrineDePlanos catalogo={catalogo.data} assinatura={cobranca.data.assinatura} /> : <Carregando />}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-bold">Cartões</h2>
            {cobranca.data.cartoes.length === 0 ? <p className="text-texto-3">Nenhum cartão salvo. No Pix, não precisa de cartão.</p> : null}
            <ul className="flex flex-col gap-3">
              {cobranca.data.cartoes.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-borda bg-white p-4">
                  <CreditCard aria-hidden className="size-6 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{descreverCartao(c)}</span>
                    <span className="flex items-center gap-2 text-sm text-texto-3">
                      {c.validade ? `Vence ${c.validade}` : null}
                      {c.principal ? <Selo tom="piscina">Principal</Selo> : null}
                    </span>
                  </span>
                  {!c.principal ? (
                    <Button variant="texto" onClick={() => principal.mutate(c.id)}>
                      Tornar principal
                    </Button>
                  ) : null}
                  <Confirmar
                    titulo={`Apagar ${descreverCartao(c)}?`}
                    texto="Ele sai daqui e da Pagar.me."
                    confirmar="Apagar"
                    aoConfirmar={() => excluir.mutate(c.id)}
                    gatilho={
                      <button type="button" aria-label={`Apagar ${descreverCartao(c)}`} className="inline-flex size-11 items-center justify-center rounded-full text-link hover:bg-coral-claro">
                        <Trash2 aria-hidden className="size-5" />
                      </button>
                    }
                  />
                </li>
              ))}
            </ul>
            <Aviso>{principal.isError ? mensagemErro(principal.error) : excluir.isError ? mensagemErro(excluir.error) : null}</Aviso>
            {catalogo.data?.chavePublica ? (
              <Button asChild variant="contorno" className="self-start">
                <Link to="/cartao">
                  <CreditCard aria-hidden /> Adicionar cartão
                </Link>
              </Button>
            ) : null}
          </section>

          <Link to="/cobranca" className="flex min-h-11 items-center gap-3 rounded-2xl border border-borda bg-white p-4 hover:border-borda-forte">
            <UserRound aria-hidden className="size-6 shrink-0" />
            <span className="flex-1">
              <span className="block font-semibold">Dados de cobrança</span>
              <span className="block text-sm text-texto-3">{cobranca.data.cadastro ? "CPF e celular na Pagar.me. Clique para atualizar." : "CPF e celular, pedidos pela Pagar.me para pagar."}</span>
            </span>
            <ChevronRight aria-hidden className="size-5 text-texto-3" />
          </Link>

          <Link to="/compras" className="flex min-h-11 items-center gap-3 rounded-2xl border border-borda bg-white p-4 hover:border-borda-forte">
            <Receipt aria-hidden className="size-6 shrink-0" />
            <span className="flex-1">
              <span className="block font-semibold">Minhas compras</span>
              <span className="block text-sm text-texto-3">Os Passes que você comprou e o pedido de reembolso em até 7 dias.</span>
            </span>
            <ChevronRight aria-hidden className="size-5 text-texto-3" />
          </Link>
        </div>
      )}
    </Pagina>
  );
}
