import { createFileRoute, Link } from "@tanstack/react-router";
import { Receipt, Undo2 } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando, ConfirmarComTexto, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useMinhasCompras, usePedirCancelamento } from "@/lib/consultas";
import { dataCompra, tomDaCompra } from "@/lib/compras";
import { reais } from "@/lib/dinheiro";
import type { MinhaCompra } from "@/lib/tipos";

/** Minhas compras (decisão 32): os Passes pagos e o pedido de cancelamento com reembolso em até 7 dias. Igual ao app. */
export const Route = createFileRoute("/compras")({
  component: () => (
    <AreaLogada>
      <TelaCompras />
    </AreaLogada>
  ),
});

function TelaCompras() {
  const lista = useMinhasCompras();
  const pedir = usePedirCancelamento();

  return (
    <Pagina>
      <Voltar to="/pagamento" rotulo="Planos e pagamento" />
      <h1 className="font-display mb-3 text-4xl leading-tight">Minhas compras</h1>
      {lista.data ? (
        <p className="mb-6 text-texto-2">
          Comprou no Pix ou no cartão e mudou de ideia? Até {lista.data.prazoDias} dias depois do pagamento, dá para pedir o cancelamento com reembolso de 100%.
        </p>
      ) : null}
      {lista.isError ? (
        <Aviso>{mensagemErro(lista.error)}</Aviso>
      ) : !lista.data ? (
        <Carregando />
      ) : lista.data.compras.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-3xl border border-borda bg-white p-6">
          <Receipt aria-hidden className="size-8 text-texto-3" />
          <p className="text-texto-2">Nenhuma compra por aqui ainda. Os Passes que você comprar aparecem nesta lista.</p>
        </div>
      ) : (
        <>
          <Aviso>{pedir.isError ? mensagemErro(pedir.error) : null}</Aviso>
          <ul className="flex flex-col gap-3">
            {lista.data.compras.map((c) => (
              <ItemCompra key={c.id} compra={c} pedindo={pedir.isPending} aoPedir={(motivo) => pedir.mutate({ compraId: c.id, motivo: motivo || undefined })} />
            ))}
          </ul>
        </>
      )}
    </Pagina>
  );
}

function ItemCompra({ compra: c, pedindo, aoPedir }: { compra: MinhaCompra; pedindo: boolean; aoPedir: (motivo: string) => void }) {
  return (
    <li aria-label={`${c.nome}, ${reais(c.valor)}`} className="flex flex-col gap-3 rounded-3xl border border-borda bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className="min-w-0">
          <span className="block text-lg font-bold">{c.nome}</span>
          {c.viagem ? (
            <Link to="/viagens/$id" params={{ id: c.viagem.id }} className="text-link underline-offset-2 hover:underline">
              {c.viagem.nome}
            </Link>
          ) : null}
        </span>
        <span className="text-lg font-bold">{reais(c.valor)}</span>
      </div>
      <p className="text-sm text-texto-3">
        {c.formaDePagar} · {dataCompra(c.pagaEm)}
      </p>
      <div className="flex flex-col items-start gap-1">
        <Selo tom={tomDaCompra(c)}>{c.rotulo}</Selo>
        {c.detalhe ? <p className="text-sm text-texto-2">{c.detalhe}</p> : null}
        {c.aviso ? <p className="text-sm text-texto-2">{c.aviso}</p> : null}
      </div>
      {c.podeCancelar ? (
        <div className="flex flex-col items-start gap-1">
          <ConfirmarComTexto
            titulo={`Cancelar o ${c.nome}?`}
            texto={`A equipe do Viajunto analisa e responde por e-mail. Aprovado, você recebe os ${reais(c.valor)} de volta${c.viagem ? ` e ${c.viagem.nome} volta para o plano de antes` : ""}.`}
            rotulo="Quer contar o motivo? (opcional)"
            placeholder="Ex.: a viagem foi cancelada"
            confirmar="Pedir cancelamento"
            aoConfirmar={aoPedir}
            gatilho={
              <Button variant="perigo" tamanho="pequeno" disabled={pedindo}>
                <Undo2 aria-hidden /> Pedir cancelamento e reembolso
              </Button>
            }
          />
          {c.cancelarAte ? <p className="text-sm text-texto-3">Dá para pedir até {dataCompra(c.cancelarAte)}.</p> : null}
        </div>
      ) : null}
    </li>
  );
}
