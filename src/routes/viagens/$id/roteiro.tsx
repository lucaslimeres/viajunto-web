import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, CircleAlert, Pencil, Plus } from "lucide-react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { COR_TIPO } from "@/features/viagens/roteiro";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useEuVou, useRoteiro, useViagem } from "@/lib/consultas";
import { diaDaSemana, paraData, paraIso } from "@/lib/datas";
import { TIPOS_ROTEIRO } from "@/lib/esquemas";
import { cn } from "@/lib/utils";
import type { DiaRoteiro, ItemRoteiro } from "@/lib/tipos";

/** Roteiro dia a dia, igual ao app. `?dia=` guarda o dia escolhido. */
export const Route = createFileRoute("/viagens/$id/roteiro")({
  validateSearch: z.object({ dia: z.string().optional().catch(undefined) }),
  component: () => (
    <AreaLogada>
      <TelaRoteiro />
    </AreaLogada>
  ),
});

/** Hoje, se a viagem estiver acontecendo; senão, o primeiro dia. */
function diaInicial(dias: DiaRoteiro[]) {
  const hoje = paraIso(new Date());
  return dias.find((d) => d.data === hoje)?.data ?? dias[0]?.data ?? null;
}

function TelaRoteiro() {
  const { id } = Route.useParams();
  const { dia: escolhido } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const viagem = useViagem(id);
  const roteiro = useRoteiro(id);
  const euVou = useEuVou(id);
  const voltar = <Voltar to="/viagens/$id" params={{ id }} rotulo="Viagem" />;

  const erro = viagem.error ?? roteiro.error;
  if (erro)
    return (
      <Pagina>
        {voltar}
        <Aviso>{mensagemErro(erro)}</Aviso>
      </Pagina>
    );
  if (!viagem.data || !roteiro.data) return <Carregando />;
  const v = viagem.data;
  const dias = roteiro.data.dias;
  const organizo = v.papel === "organizador";
  const data = escolhido && dias.some((d) => d.data === escolhido) ? escolhido : diaInicial(dias);
  const dia = dias.find((d) => d.data === data);

  return (
    <Pagina>
      {voltar}
      <p className="text-sm font-bold tracking-wide text-texto-3 uppercase">
        {v.nome} · {dias.length === 1 ? "1 dia" : `${dias.length} dias`}
      </p>
      <h1 className="font-display mb-5 text-5xl leading-tight">Roteiro</h1>

      <div role="tablist" aria-label="Dias da viagem" className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1">
        {dias.map((d) => {
          const ativo = d.data === data;
          return (
            <button
              key={d.data}
              type="button"
              role="tab"
              aria-selected={ativo}
              onClick={() => void navigate({ search: { dia: d.data }, replace: true })}
              className={cn(
                "flex min-h-18 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border",
                ativo ? "border-grafite bg-grafite text-areia" : "border-borda bg-white hover:border-borda-forte",
              )}
            >
              <span className="text-sm">{diaDaSemana(d.data)}</span>
              <span className="text-2xl font-bold">{paraData(d.data).getDate()}</span>
            </button>
          );
        })}
      </div>

      {dia ? (
        <>
          <div className="mb-4 flex items-center gap-2">
            <h2 className="flex-1 text-2xl font-bold">{dia.titulo ?? "Programação do dia"}</h2>
            {organizo ? (
              <Link
                to="/viagens/$id/dia"
                params={{ id }}
                search={{ data: dia.data }}
                aria-label="Editar título e aviso do dia"
                className="inline-flex size-11 items-center justify-center rounded-full hover:bg-white"
              >
                <Pencil aria-hidden className="size-5" />
              </Link>
            ) : null}
          </div>

          {dia.itens.length ? (
            <ol className="mb-6">
              {dia.itens.map((item, n) => (
                <Linha
                  key={item.id}
                  id={id}
                  item={item}
                  ultimo={n === dia.itens.length - 1}
                  organizo={organizo}
                  marcando={euVou.isPending && euVou.variables?.itemId === item.id}
                  aoMarcar={() => euVou.mutate({ itemId: item.id, vou: !item.vou })}
                />
              ))}
            </ol>
          ) : (
            <p className="mb-6 text-texto-3">{organizo ? "Nada nesse dia ainda. Adicione o primeiro programa." : "Nada nesse dia ainda."}</p>
          )}
          {euVou.isError ? <Aviso>{mensagemErro(euVou.error)}</Aviso> : null}

          {dia.aviso ? (
            <p className="mb-6 flex gap-3 rounded-3xl bg-sol-claro p-5">
              <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
              {dia.aviso}
            </p>
          ) : null}

          {organizo ? (
            <Button asChild tamanho="grande" className="w-full">
              <Link to="/viagens/$id/programa" params={{ id }} search={{ data: dia.data }}>
                <Plus aria-hidden /> Adicionar programa
              </Link>
            </Button>
          ) : null}
        </>
      ) : null}
    </Pagina>
  );
}

function Linha({ id, item, ultimo, organizo, marcando, aoMarcar }: { id: string; item: ItemRoteiro; ultimo: boolean; organizo: boolean; marcando: boolean; aoMarcar: () => void }) {
  const tipo = TIPOS_ROTEIRO.find((t) => t.valor === item.tipo)?.titulo;
  const subtitulo = [tipo, item.detalhe].filter(Boolean).join(" · ");
  const vao = item.totalVao === 1 ? "1 vai" : `${item.totalVao} vão`;
  const conteudo = (
    <>
      <p className="text-lg font-bold">{item.titulo}</p>
      {subtitulo ? <p className="text-sm text-texto-3">{subtitulo}</p> : null}
      {item.opcional ? <p className="text-[13px] font-semibold text-texto-3">Opcional · {vao}</p> : null}
    </>
  );
  return (
    <li className="flex gap-3">
      <span className="w-16 shrink-0 pt-0.5 font-bold">{item.hora ?? "Dia todo"}</span>
      <span aria-hidden className="flex w-5 shrink-0 flex-col items-center">
        <span className={cn("mt-1 size-[18px] rounded-full border-[3px] border-areia ring-1 ring-borda-forte", COR_TIPO[item.tipo])} />
        {!ultimo ? <span className="mt-0.5 w-0.5 flex-1 bg-borda-forte" /> : null}
      </span>
      {organizo ? (
        <Link to="/viagens/$id/programa" params={{ id }} search={{ itemId: item.id }} aria-label={`Editar ${item.titulo}`} className="min-w-0 flex-1 pb-6 hover:opacity-80">
          {conteudo}
        </Link>
      ) : (
        <div className="min-w-0 flex-1 pb-6">{conteudo}</div>
      )}
      {item.opcional ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={item.vou}
          aria-label={`Eu vou: ${item.titulo}`}
          disabled={marcando}
          onClick={aoMarcar}
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start rounded-full border-[1.5px] border-grafite px-4 font-bold disabled:opacity-60",
            item.vou ? "bg-grafite text-areia" : "bg-transparent hover:bg-white",
          )}
        >
          {item.vou ? <Check aria-hidden className="size-4" strokeWidth={3} /> : null}
          {item.vou ? "Vou" : "Eu vou"}
        </button>
      ) : null}
    </li>
  );
}
