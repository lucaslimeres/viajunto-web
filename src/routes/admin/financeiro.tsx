import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { z } from "zod";
import { Aviso, Carregando } from "@/components/ui/app";
import { Numero, Secao, TabelaAssinaturas, TabelaCompras } from "@/features/admin/pecas";
import { mensagemErro } from "@/lib/api";
import { useFinanceiroAdmin } from "@/lib/consultas";
import { reais } from "@/lib/dinheiro";
import type { Soma } from "@/lib/tipos";

/** Financeiro de um mês: Passes vendidos, cortesias, assinaturas (com o MRR) e as compras. */
export const Route = createFileRoute("/admin/financeiro")({
  validateSearch: z.object({ mes: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional().catch(undefined) }),
  component: Financeiro,
});

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const nomeDoMes = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;
function somarMes(mes: string, n: number) {
  const [a, m] = mes.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
const vendas = (s: Soma) => `${s.quantidade} ${s.quantidade === 1 ? "venda" : "vendas"}`;

function Financeiro() {
  const { mes } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const financeiro = useFinanceiroAdmin(mes);
  const atual = financeiro.data?.mes ?? mes;
  const irPara = (n: number) => atual && void navigate({ search: { mes: somarMes(atual, n) } });

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl leading-tight">Financeiro</h1>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Mês anterior" onClick={() => irPara(-1)} className="inline-flex size-11 items-center justify-center rounded-full hover:bg-white">
            <ChevronLeft aria-hidden />
          </button>
          <span className="min-w-44 text-center font-bold capitalize" aria-live="polite">
            {atual ? nomeDoMes(atual) : ""}
          </span>
          <button type="button" aria-label="Próximo mês" onClick={() => irPara(1)} className="inline-flex size-11 items-center justify-center rounded-full hover:bg-white">
            <ChevronRight aria-hidden />
          </button>
        </div>
      </div>

      {financeiro.isError ? (
        <Aviso>{mensagemErro(financeiro.error)}</Aviso>
      ) : !financeiro.data ? (
        <Carregando />
      ) : (
        <>
          <Secao titulo="Passes">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Numero rotulo="Receita dos Passes" valor={reais(financeiro.data.passes.total.valor)} apoio={vendas(financeiro.data.passes.total)} />
              <Numero rotulo="Passe Viagem" valor={reais(financeiro.data.passes.porPasse.viagem.valor)} apoio={vendas(financeiro.data.passes.porPasse.viagem)} />
              <Numero rotulo="Passe Galera" valor={reais(financeiro.data.passes.porPasse.galera.valor)} apoio={vendas(financeiro.data.passes.porPasse.galera)} />
              <Numero rotulo="Cortesias" valor={financeiro.data.passes.cortesias} apoio="Dadas pelo painel, fora da receita" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Numero rotulo="No Pix" valor={reais(financeiro.data.passes.porMetodo.pix.valor)} apoio={vendas(financeiro.data.passes.porMetodo.pix)} />
              <Numero rotulo="No cartão" valor={reais(financeiro.data.passes.porMetodo.cartao.valor)} apoio={vendas(financeiro.data.passes.porMetodo.cartao)} />
              <Numero rotulo="Pela loja (App Store e Google Play)" valor={reais(financeiro.data.passes.porMetodo.loja.valor)} apoio={`${vendas(financeiro.data.passes.porMetodo.loja)} · valor antes da taxa da loja`} />
            </div>
          </Secao>

          <Secao titulo="Assinaturas">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Numero rotulo="Ativas hoje" valor={financeiro.data.assinaturas.total} apoio={`${financeiro.data.assinaturas.mensal} mensais · ${financeiro.data.assinaturas.anual} anuais`} />
              <Numero rotulo="Receita recorrente (MRR)" valor={reais(financeiro.data.assinaturas.mrr)} apoio="A mensal inteira e 1/12 da anual" />
              <Numero rotulo="Novas no mês" valor={financeiro.data.assinaturas.novas} />
              <Numero rotulo="Canceladas no mês" valor={financeiro.data.assinaturas.canceladas} />
            </div>
            {financeiro.data.listaDeAssinaturas ? <TabelaAssinaturas assinaturas={financeiro.data.listaDeAssinaturas} /> : null}
          </Secao>

          <Secao titulo="Compras do mês">
            <TabelaCompras compras={financeiro.data.compras} />
            {financeiro.data.compras.length === 200 ? <p className="text-sm text-texto-3">Mostrando as 200 mais novas.</p> : null}
          </Secao>
        </>
      )}
    </div>
  );
}
