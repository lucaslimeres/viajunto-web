import { createFileRoute, Link } from "@tanstack/react-router";
import { CircleCheck, Receipt } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando } from "@/components/ui/app";
import { ErroOuPlano } from "@/features/viagens/planos";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Pilulas } from "@/features/viagens/contas";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useGrupos, useLancarNota, useNota, useSimulacaoNota, useViagem } from "@/lib/consultas";
import { reais } from "@/lib/dinheiro";
import { CATEGORIAS_DESPESA, esquemaDescricaoDespesa } from "@/lib/esquemas";
import { emissao, opcoesDeDestino, participantesDoDestino, quantidadeItem, type DestinoItem } from "@/lib/nota";
import type { CategoriaDespesa, GrupoConsumo, Membro, NotaFiscal } from "@/lib/tipos";

/** Os itens da nota: cada um vai para Todos, um grupo de consumo ou Só eu, e a API diz a parte de cada um. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/nota")({
  validateSearch: z.object({ notaId: z.string().catch("") }),
  component: () => (
    <AreaLogada>
      <TelaNota />
    </AreaLogada>
  ),
});

function TelaNota() {
  const { id } = Route.useParams();
  const { notaId } = Route.useSearch();
  const viagem = useViagem(id);
  const nota = useNota(id, notaId);
  const grupos = useGrupos(id);
  const erro = viagem.error ?? nota.error ?? grupos.error;
  const voltar = <Voltar to="/viagens/$id/contas" params={{ id }} rotulo="Contas" />;
  if (erro)
    return (
      <Pagina>
        {voltar}
        <Aviso>{mensagemErro(erro)}</Aviso>
      </Pagina>
    );
  if (!viagem.data || !nota.data || !grupos.data) return <Carregando />;
  return (
    <Pagina>
      {voltar}
      <Itens key={nota.data.id} viagemId={id} nota={nota.data} membros={viagem.data.membros} grupos={grupos.data} />
    </Pagina>
  );
}

function Itens({ viagemId, nota, membros, grupos }: { viagemId: string; nota: NotaFiscal; membros: Membro[]; grupos: GrupoConsumo[] }) {
  const eu = membros.find((m) => m.voce)!;
  const lancar = useLancarNota(viagemId, nota.id);
  const opcoes = useMemo(() => opcoesDeDestino(membros, grupos), [membros, grupos]);
  const [destinos, setDestinos] = useState<DestinoItem[]>(() => nota.itens.map(() => "todos"));
  const [descricao, setDescricao] = useState(nota.emitente.nome.slice(0, 60));
  const [categoria, setCategoria] = useState<CategoriaDespesa>("mercado");
  const [pagoPor, setPagoPor] = useState(eu.id);
  const [minhaParteLancada, setMinhaParteLancada] = useState<number | null>(null);

  const itens = useMemo(() => destinos.map((d) => ({ participantes: participantesDoDestino(d, membros, grupos) })), [destinos, membros, grupos]);
  const [itensSimulados, setItensSimulados] = useState(itens);
  useEffect(() => {
    const t = setTimeout(() => setItensSimulados(itens), 250);
    return () => clearTimeout(t);
  }, [itens]);
  const simulacao = useSimulacaoNota(viagemId, nota.id, nota.lancada ? null : itensSimulados);
  const descricaoOk = esquemaDescricaoDespesa.safeParse(descricao);

  if (nota.lancada)
    return (
      <section className="flex flex-col items-center gap-4 py-10 text-center">
        <CircleCheck aria-hidden className="size-14 text-tinta-piscina" />
        <h1 className="font-display text-4xl leading-tight">{minhaParteLancada !== null ? "Nota nas contas!" : "Essa nota já está nas contas"}</h1>
        <p className="max-w-md text-texto-3">
          {minhaParteLancada !== null
            ? `${nota.emitente.nome}, ${reais(nota.total)}. Sua parte: ${reais(minhaParteLancada)}. Todo mundo que tem parte foi avisado.`
            : "Ela já virou uma despesa. Para lançar de novo, apague a despesa nas Contas."}
        </p>
        <Button asChild tamanho="grande">
          <Link to="/viagens/$id/contas" params={{ id: viagemId }}>
            Ver as contas
          </Link>
        </Button>
      </section>
    );

  const partes = simulacao.data?.partes.filter((p) => p.valor > 0) ?? [];
  const esperando = !simulacao.data || simulacao.isPlaceholderData || itensSimulados !== itens;

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (!descricaoOk.success || esperando) return;
        const minha = simulacao.data?.minhaParte ?? 0;
        lancar.mutate({ itens, pagoPor, descricao: descricaoOk.data, categoria }, { onSuccess: () => setMinhaParteLancada(minha) });
      }}
    >
      <h1 className="font-display text-4xl leading-tight">Quem fica com o quê?</h1>
      <section className="flex items-center gap-3 rounded-3xl border border-borda bg-white p-4">
        <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-piscina-claro text-tinta-piscina">
          <Receipt className="size-5" />
        </span>
        <span className="flex-1">
          <span className="block font-bold">{nota.emitente.nome}</span>
          <span className="block text-sm text-texto-3">
            {nota.itens.length} {nota.itens.length === 1 ? "item" : "itens"}
            {nota.emitidaEm ? ` · ${emissao(nota.emitidaEm)}` : ""}
          </span>
        </span>
        <span className="text-lg font-bold">{reais(nota.total)}</span>
      </section>
      <p className="-mt-2 text-sm text-texto-3">Escolha o grupo de cada item. O desconto da nota já entra na conta.</p>

      <ul className="flex flex-col gap-3">
        {nota.itens.map((item, i) => (
          <li key={i} className="flex flex-col gap-3 rounded-3xl border border-borda bg-white p-4">
            <div className="flex items-center gap-3">
              <span className="flex-1">
                <span className="block font-semibold">{item.descricao}</span>
                <span className="block text-sm text-texto-3">
                  {quantidadeItem(item.quantidade, item.unidade)} × {reais(item.valorUnitario)}
                </span>
              </span>
              <span className="font-bold">{reais(simulacao.data?.itens[i]?.valor ?? item.valor)}</span>
            </div>
            <fieldset>
              <legend className="sr-only">Para quem: {item.descricao}</legend>
              <div className="flex flex-wrap gap-2">
                {opcoes.map((o) => (
                  <label
                    key={o.valor}
                    className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border border-borda-forte bg-areia px-4 text-[15px] font-semibold has-focus-visible:outline-3 has-focus-visible:outline-link ${
                      o.valor === "eu" ? "has-checked:border-piscina has-checked:bg-piscina-claro has-checked:text-tinta-piscina" : "has-checked:border-grafite has-checked:bg-grafite has-checked:text-areia"
                    }`}
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      name={`item-${i}`}
                      aria-label={`${item.descricao}: ${o.titulo}`}
                      checked={destinos[i] === o.valor}
                      onChange={() => setDestinos((d) => d.map((x, j) => (j === i ? o.valor : x)))}
                    />
                    {o.titulo}
                  </label>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ul>

      {grupos.length === 0 ? (
        <Link to="/viagens/$id/grupos" params={{ id: viagemId }} className="inline-flex min-h-11 items-center self-start font-bold text-link hover:underline">
          Criar um grupo, como Quem bebe
        </Link>
      ) : null}

      <Campo rotulo="Descrição" maxLength={60} value={descricao} onChange={(e) => setDescricao(e.target.value)} erro={!descricaoOk.success ? descricaoOk.error.issues[0]?.message : undefined} />
      <Pilulas rotulo="Categoria" opcoes={CATEGORIAS_DESPESA} valor={categoria} aoMudar={setCategoria} />
      <Pilulas rotulo="Quem pagou" opcoes={membros.map((m) => ({ valor: m.id, titulo: m.voce ? "Você" : m.nome }))} valor={pagoPor} aoMudar={setPagoPor} />

      <div aria-live="polite" className="flex flex-col gap-3">
        {partes.length ? (
          <div className="rounded-2xl bg-piscina-claro p-4 text-tinta-piscina">
            <p className="mb-2 font-bold">Fica assim</p>
            <ul className="flex flex-col gap-1">
              {partes.map((p) => (
                <li key={p.pessoa.id} className="flex justify-between gap-3">
                  <span className="min-w-0 [overflow-wrap:anywhere]">{p.pessoa.id === eu.id ? "Você" : p.pessoa.nome}</span>
                  <span className="font-semibold">{reais(p.valor)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="flex items-center gap-3 rounded-2xl bg-piscina-claro px-5 py-4 text-tinta-piscina">
          <span className="flex-1 font-semibold">Sua parte nesta nota</span>
          <span className="text-xl font-bold">{simulacao.data ? reais(simulacao.data.minhaParte) : "…"}</span>
        </div>
        <ErroOuPlano erro={simulacao.isError ? simulacao.error : null} viagemId={viagemId} />
      </div>

      <ErroOuPlano erro={lancar.isError ? lancar.error : null} viagemId={viagemId} />
      <Button type="submit" tamanho="grande" disabled={lancar.isPending || esperando}>
        Lançar nas contas
      </Button>
    </form>
  );
}
