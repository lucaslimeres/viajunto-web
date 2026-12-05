import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Plus, ShoppingCart } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useCompras, useMarcarComprado } from "@/lib/consultas";
import type { ItemCompra } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** A lista de compras do grupo: o que falta primeiro, depois o que já foi comprado. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/compras")({
  component: () => (
    <AreaLogada>
      <TelaCompras />
    </AreaLogada>
  ),
});

function TelaCompras() {
  const { id } = Route.useParams();
  const compras = useCompras(id);
  const marcar = useMarcarComprado(id);
  const d = compras.data;
  return (
    <Pagina>
      <Voltar to="/viagens/$id" params={{ id }} rotulo="Viagem" />
      <div className="mb-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-4xl leading-tight">Lista de compras</h1>
        <Button asChild>
          <Link to="/viagens/$id/item" params={{ id }}>
            <Plus aria-hidden />
            Adicionar item
          </Link>
        </Button>
      </div>
      {compras.isError ? (
        <Aviso>{mensagemErro(compras.error)}</Aviso>
      ) : !d ? (
        <Carregando />
      ) : !d.itens.length ? (
        <div className="mt-6 flex flex-col items-center gap-2 rounded-3xl border border-borda bg-white p-8 text-center">
          <ShoppingCart aria-hidden className="size-7 text-texto-3" />
          <p className="font-bold">A lista está vazia</p>
          <p className="text-sm text-texto-3">Carvão, gelo, protetor… Anote o que precisa e quem fica com cada coisa.</p>
        </div>
      ) : (
        <>
          <p className="mb-6 text-texto-2">
            {d.faltam ? (d.faltam === 1 ? "Falta 1 item" : `Faltam ${d.faltam} itens`) : "Tudo comprado! Bora?"}
            {d.comprados ? ` · ${d.comprados} ${d.comprados === 1 ? "comprado" : "comprados"}` : ""}
          </p>
          <Aviso>{marcar.isError ? mensagemErro(marcar.error) : null}</Aviso>
          <Lista viagemId={id} itens={d.itens.filter((i) => !i.comprado)} aoMarcar={(i) => marcar.mutate({ itemId: i.id, comprado: !i.comprado })} />
          {d.comprados ? (
            <>
              <h2 className="mt-8 mb-3 text-[13px] font-bold tracking-wide text-texto-3 uppercase">Comprados</h2>
              <Lista viagemId={id} itens={d.itens.filter((i) => i.comprado)} aoMarcar={(i) => marcar.mutate({ itemId: i.id, comprado: !i.comprado })} />
            </>
          ) : null}
        </>
      )}
    </Pagina>
  );
}

function Lista({ viagemId, itens, aoMarcar }: { viagemId: string; itens: ItemCompra[]; aoMarcar: (i: ItemCompra) => void }) {
  return (
    <ul className="flex flex-col gap-2">
      {itens.map((i) => {
        const quem = i.comprado
          ? i.compradoPor
            ? `Comprado por ${i.compradoPor.voce ? "você" : i.compradoPor.nome}`
            : "Comprado"
          : i.responsavel
            ? `Fica com ${i.responsavel.voce ? "você" : i.responsavel.nome}`
            : null;
        return (
          <li key={i.id} className={cn("flex items-center rounded-2xl border border-borda", i.comprado ? "bg-transparent" : "bg-white")}>
            <label className="flex size-13 shrink-0 cursor-pointer items-center justify-center">
              <input type="checkbox" aria-label={`${i.nome}: comprado`} checked={i.comprado} onChange={() => aoMarcar(i)} className="size-5 accent-piscina" />
            </label>
            <Link
              to="/viagens/$id/item"
              params={{ id: viagemId }}
              search={{ itemId: i.id }}
              aria-label={`Editar ${i.nome}`}
              className="flex min-h-13 flex-1 items-center gap-2 py-2 pr-3"
            >
              <span className="flex-1">
                <span className={cn("block font-semibold", i.comprado && "text-texto-3 line-through")}>
                  {i.nome}
                  {i.quantidade ? <span className="font-normal text-texto-3"> · {i.quantidade}</span> : null}
                </span>
                {quem ? <span className="block text-sm text-texto-3">{quem}</span> : null}
              </span>
              <ChevronRight aria-hidden className="size-5 text-texto-3" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
