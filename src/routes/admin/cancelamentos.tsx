import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { Aviso, Carregando, Confirmar, ConfirmarComTexto, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { dataHora } from "@/features/admin/formatos";
import { Secao } from "@/features/admin/pecas";
import { mensagemErro } from "@/lib/api";
import { useCancelamentosAdmin, useDecidirCancelamento } from "@/lib/consultas";
import { reais } from "@/lib/dinheiro";
import type { CancelamentoAdmin, FiltroCancelamentos } from "@/lib/tipos";

/**
 * Pedidos de cancelamento com reembolso (decisão 32). Aprovar estorna 100% na Pagar.me e tira o
 * Passe da viagem; recusar pede uma resposta, que vai por e-mail para quem pediu.
 */
export const Route = createFileRoute("/admin/cancelamentos")({ component: Cancelamentos });

const FILTROS: { valor: FiltroCancelamentos; rotulo: string }[] = [
  { valor: "pendentes", rotulo: "Pendentes" },
  { valor: "todos", rotulo: "Todos" },
];

const SITUACAO: Record<CancelamentoAdmin["situacao"], { rotulo: string; tom: "sol" | "piscina" | "areia" | "coral" }> = {
  pedido: { rotulo: "Pendente", tom: "sol" },
  estornando: { rotulo: "Estornando", tom: "sol" },
  aprovado: { rotulo: "Aprovado", tom: "piscina" },
  recusado: { rotulo: "Recusado", tom: "areia" },
};

function Cancelamentos() {
  const [filtro, setFiltro] = useState<FiltroCancelamentos>("pendentes");
  const lista = useCancelamentosAdmin(filtro);
  const decidir = useDecidirCancelamento();

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display mb-2 text-4xl leading-tight">Cancelamentos</h1>
        <p className="text-texto-2">Pedidos de reembolso de 100% feitos em até 7 dias depois do pagamento, no Pix ou no cartão. Compra pela loja se reembolsa na própria loja.</p>
      </div>

      <Secao
        titulo={lista.data ? `${lista.data.pendentes} ${lista.data.pendentes === 1 ? "pendente" : "pendentes"}` : "Pedidos"}
        acao={
          <div role="radiogroup" aria-label="Mostrar" className="flex gap-2">
            {FILTROS.map((f) => (
              <button
                key={f.valor}
                type="button"
                role="radio"
                aria-checked={filtro === f.valor}
                onClick={() => setFiltro(f.valor)}
                className="inline-flex min-h-11 items-center rounded-full border border-borda bg-white px-4 font-semibold text-grafite hover:border-borda-forte aria-checked:border-grafite aria-checked:bg-noite aria-checked:text-areia"
              >
                {f.rotulo}
              </button>
            ))}
          </div>
        }
      >
        <Aviso>{decidir.isError ? mensagemErro(decidir.error) : null}</Aviso>
        {lista.isError ? (
          <Aviso>{mensagemErro(lista.error)}</Aviso>
        ) : !lista.data ? (
          <Carregando />
        ) : lista.data.cancelamentos.length === 0 ? (
          <p className="rounded-3xl border border-borda bg-white p-5 text-texto-2">{filtro === "pendentes" ? "Nenhum pedido esperando. Tudo em dia!" : "Nenhum pedido de cancelamento ainda."}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {lista.data.cancelamentos.map((x) => (
              <Pedido key={x.id} pedido={x} ocupado={decidir.isPending} aoAprovar={() => decidir.mutate({ id: x.id, aprovar: true })} aoRecusar={(resposta) => decidir.mutate({ id: x.id, aprovar: false, resposta })} />
            ))}
          </ul>
        )}
      </Secao>
    </div>
  );
}

/** Onde o dinheiro voltou, depois da data da decisão. */
function estornoNoTexto(x: CancelamentoAdmin) {
  const onde = x.compra.metodo === "loja" ? (x.compra.loja === "google" ? "no Google Play" : "na App Store") : "na Pagar.me";
  if (x.estorno === "na_loja") return ". Passe tirado; o reembolso de compra na App Store é com a Apple.";
  if (x.estorno === "estornado") return `. Estornado ${onde}.`;
  if (x.estorno === "processando") return `. Estorno em processamento ${onde}.`;
  return ". Tirado da viagem.";
}

function Pedido({ pedido: x, ocupado, aoAprovar, aoRecusar }: { pedido: CancelamentoAdmin; ocupado: boolean; aoAprovar: () => void; aoRecusar: (resposta: string) => void }) {
  const quem = x.pessoa ? (x.pessoa.nome ?? x.pessoa.email) : "Conta apagada";
  const s = SITUACAO[x.situacao];
  return (
    <li aria-label={`${x.compra.nome} de ${quem}`} className="flex flex-col gap-3 rounded-3xl border border-borda bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2 text-lg font-bold">
            {x.compra.nome} · {reais(x.compra.valor)} <Selo tom={s.tom}>{s.rotulo}</Selo>
          </span>
          <span className="block text-sm text-texto-3">
            {quem}
            {x.pessoa ? ` · ${x.pessoa.email}` : ""}
          </span>
        </span>
        <span className="text-sm text-texto-3">Pedido em {dataHora(x.pedidoEm)}</span>
      </div>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="font-semibold">Pagamento</dt>
        <dd>
          {x.compra.formaDePagar}, em {dataHora(x.compra.pagaEm)}
        </dd>
        <dt className="font-semibold">Viagem</dt>
        <dd>
          {x.compra.viagem ? (
            <Link to="/admin/viagens/$id" params={{ id: x.compra.viagem.id }} className="text-link underline-offset-2 hover:underline">
              {x.compra.viagem.nome}
            </Link>
          ) : (
            "Sem viagem"
          )}
        </dd>
        <dt className="font-semibold">Motivo</dt>
        <dd>{x.pelaEquipe ? "Cancelada pela equipe, sem pedido" : (x.motivo ?? "Não informado")}</dd>
        {x.decididoEm ? (
          <>
            <dt className="font-semibold">Decisão</dt>
            <dd>
              {dataHora(x.decididoEm)}
              {x.decididoPor ? `, por ${x.decididoPor}` : ""}
              {x.situacao === "aprovado" ? estornoNoTexto(x) : ""}
            </dd>
          </>
        ) : null}
        {x.resposta ? (
          <>
            <dt className="font-semibold">Resposta</dt>
            <dd>{x.resposta}</dd>
          </>
        ) : null}
      </dl>
      {x.erro && x.situacao === "pedido" ? <Aviso>{`A última tentativa de estorno falhou: ${x.erro}`}</Aviso> : null}
      {x.situacao === "pedido" ? (
        <div className="flex flex-wrap gap-3">
          <Confirmar
            titulo={`Aprovar o reembolso de ${reais(x.compra.valor)}?`}
            texto={`O valor volta inteiro para ${quem} pela Pagar.me${x.compra.viagem ? ` e ${x.compra.viagem.nome} perde o ${x.compra.nome}` : ""}. Não dá para desfazer.`}
            confirmar="Aprovar e estornar"
            aoConfirmar={aoAprovar}
            gatilho={
              <Button variant="piscina" tamanho="pequeno" disabled={ocupado}>
                <Check aria-hidden /> Aprovar
              </Button>
            }
          />
          <ConfirmarComTexto
            titulo="Recusar o cancelamento?"
            texto={`${quem} recebe a resposta por e-mail. A compra continua valendo.`}
            rotulo="Resposta para quem pediu"
            placeholder="Ex.: o prazo de 7 dias já tinha passado."
            confirmar="Recusar"
            minimo={3}
            tom="grafite"
            aoConfirmar={aoRecusar}
            gatilho={
              <Button variant="contorno" tamanho="pequeno" disabled={ocupado}>
                <X aria-hidden /> Recusar
              </Button>
            }
          />
        </div>
      ) : null}
    </li>
  );
}
