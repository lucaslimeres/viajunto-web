import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { esquemaTituloFoto, MAX_TITULO_FOTO } from "@/lib/configuracao";
import { useAcomodacoes, useEditarFotoAcomodacao, useExcluirFotoAcomodacao } from "@/lib/consultas";

/** Uma foto da hospedagem (decisão 40): todo mundo vê; quem organiza troca o título ou apaga. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/acomodacao-foto")({
  validateSearch: z.object({ acomodacaoId: z.string().catch(""), fotoId: z.string().catch("") }),
  component: () => (
    <AreaLogada>
      <TelaFotoDaAcomodacao />
    </AreaLogada>
  ),
});

function TelaFotoDaAcomodacao() {
  const { id } = Route.useParams();
  const { acomodacaoId, fotoId } = Route.useSearch();
  const navigate = useNavigate();
  const consulta = useAcomodacoes(id);
  const editar = useEditarFotoAcomodacao(id);
  const excluir = useExcluirFotoAcomodacao(id);
  /** O que a pessoa digitou; nulo enquanto não mexeu (vale o da API). */
  const [digitado, setDigitado] = useState<string | null>(null);
  const topo = <Voltar to="/viagens/$id/acomodacao" params={{ id }} rotulo="Voltar para a hospedagem" />;

  if (consulta.isError)
    return (
      <Pagina>
        {topo}
        <Aviso>{mensagemErro(consulta.error)}</Aviso>
      </Pagina>
    );
  if (!consulta.data) return <Carregando />;
  const a = consulta.data.acomodacoes.find((x) => x.id === acomodacaoId);
  const f = a?.fotos?.find((x) => x.id === fotoId);
  if (!a || !f)
    return (
      <Pagina>
        {topo}
        <Aviso>Essa foto não existe mais.</Aviso>
      </Pagina>
    );
  const podeEditar = consulta.data.podeEditar;
  const titulo = digitado ?? f.titulo ?? "";
  const erroTitulo = esquemaTituloFoto.safeParse(titulo).success ? undefined : `O título pode ter até ${MAX_TITULO_FOTO} letras.`;
  const mudou = titulo.trim() !== (f.titulo ?? "");

  return (
    <Pagina>
      {topo}
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-texto-3">{a.nome}</p>
          {f.titulo ? <h1 className="text-2xl font-bold">{f.titulo}</h1> : <h1 className="sr-only">Foto da hospedagem</h1>}
        </div>
        {podeEditar ? (
          <Confirmar
            gatilho={
              <button type="button" aria-label="Apagar a foto" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-borda-forte text-link hover:border-link">
                <Trash2 aria-hidden className="size-5" />
              </button>
            }
            titulo="Apagar a foto?"
            texto="Ela sai da hospedagem para todo mundo."
            confirmar="Apagar"
            aoConfirmar={() => excluir.mutate({ acomodacaoId: a.id, fotoId: f.id }, { onSuccess: () => void navigate({ to: "/viagens/$id/acomodacao", params: { id } }) })}
          />
        ) : null}
      </div>
      <img src={f.urlGrande} alt={f.titulo ?? "Foto da hospedagem"} width={f.largura} height={f.altura} className="mb-6 max-h-[75vh] w-full rounded-3xl bg-borda object-contain" />
      <Aviso>{excluir.isError ? mensagemErro(excluir.error) : editar.isError ? mensagemErro(editar.error) : null}</Aviso>
      {podeEditar ? (
        <form
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (!mudou || erroTitulo) return;
            editar.mutate({ acomodacaoId: a.id, fotoId: f.id, titulo: titulo.trim() || null }, { onSuccess: () => setDigitado(null) });
          }}
        >
          <Campo className="min-w-0 flex-1" rotulo="Título (opcional)" placeholder="Ex.: Vista da varanda" value={titulo} maxLength={MAX_TITULO_FOTO + 10} erro={erroTitulo} onChange={(e) => setDigitado(e.target.value)} />
          <Button type="submit" variant="contorno" disabled={!mudou || !!erroTitulo || editar.isPending} className={erroTitulo ? "sm:mb-7" : undefined}>
            Salvar título
          </Button>
        </form>
      ) : null}
    </Pagina>
  );
}
