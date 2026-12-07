import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { esquemaTrecho, nomeDoMeio } from "@/lib/configuracao";
import { useExcluirTrecho, useLocomocao, useSalvarTrecho } from "@/lib/consultas";
import type { MeioComTrecho, Trecho } from "@/lib/tipos";

/** Saída, chegada prevista e o link da passagem de um ônibus, trem, metrô ou avião. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/trecho")({
  validateSearch: z.object({
    tipo: z.enum(["onibus", "trem", "metro", "aviao"]).catch("onibus"),
    trechoId: z.string().optional().catch(undefined),
  }),
  component: () => (
    <AreaLogada>
      <TelaTrecho />
    </AreaLogada>
  ),
});

function TelaTrecho() {
  const { id } = Route.useParams();
  const { tipo, trechoId } = Route.useSearch();
  const consulta = useLocomocao(id);
  const atual = trechoId ? consulta.data?.trechos.find((t) => t.id === trechoId) : undefined;
  return (
    <Pagina>
      <Voltar to="/viagens/$id/locomocao" params={{ id }} rotulo="Locomoção" />
      <h1 className="font-display mb-8 text-4xl leading-tight">{nomeDoMeio(atual?.tipo ?? tipo)}</h1>
      {consulta.isError ? (
        <Aviso>{mensagemErro(consulta.error)}</Aviso>
      ) : !consulta.data ? (
        <Carregando />
      ) : trechoId && !atual ? (
        <Aviso>Esse horário não existe mais.</Aviso>
      ) : (
        <Formulario viagemId={id} tipo={atual?.tipo ?? tipo} atual={atual} />
      )}
    </Pagina>
  );
}

function Formulario({ viagemId, tipo, atual }: { viagemId: string; tipo: MeioComTrecho; atual?: Trecho }) {
  const navigate = useNavigate();
  const salvar = useSalvarTrecho(viagemId);
  const excluir = useExcluirTrecho(viagemId);
  const [f, setF] = useState({
    descricao: atual?.descricao ?? "",
    saidaData: atual?.saidaData ?? "",
    saidaHora: atual?.saidaHora ?? "",
    chegadaData: atual?.chegadaData ?? "",
    chegadaHora: atual?.chegadaHora ?? "",
    link: atual?.link ?? "",
  });
  const [enviou, setEnviou] = useState(false);
  const r = esquemaTrecho.safeParse(f);
  const erroDe = (campo: keyof typeof f) => (enviou && !r.success ? r.error.issues.find((i) => i.path[0] === campo)?.message : undefined);
  const campo = (c: keyof typeof f) => ({ value: f[c], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [c]: e.target.value })), erro: erroDe(c) });
  const voltar = () => void navigate({ to: "/viagens/$id/locomocao", params: { id: viagemId } });
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setEnviou(true);
        if (!r.success) return;
        const d = r.data;
        salvar.mutate(
          {
            trechoId: atual?.id,
            dados: { tipo, descricao: d.descricao || null, saidaData: d.saidaData, saidaHora: d.saidaHora, chegadaData: d.chegadaData || null, chegadaHora: d.chegadaHora || null, link: d.link || null },
          },
          { onSuccess: voltar },
        );
      }}
      className="flex flex-col gap-6"
    >
      <Campo rotulo="Descrição (opcional)" placeholder={tipo === "aviao" ? "Ex.: Ida, voo G3 1234" : "Ex.: Ida, saindo da Barra Funda"} maxLength={80} {...campo("descricao")} />
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-2 font-bold text-grafite">Saída</legend>
        <Campo rotulo="Dia" type="date" {...campo("saidaData")} />
        <Campo rotulo="Horário" type="time" {...campo("saidaHora")} />
      </fieldset>
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-2 font-bold text-grafite">Chegada prevista (opcional)</legend>
        <Campo rotulo="Dia" type="date" {...campo("chegadaData")} />
        <Campo rotulo="Horário" type="time" {...campo("chegadaHora")} />
      </fieldset>
      <Campo rotulo="Link para comprar a passagem (opcional)" placeholder="https://" type="url" inputMode="url" maxLength={500} {...campo("link")} />
      <Aviso>{salvar.isError ? mensagemErro(salvar.error) : excluir.isError ? mensagemErro(excluir.error) : null}</Aviso>
      <Button type="submit" tamanho="grande" disabled={salvar.isPending}>
        {salvar.isPending ? "Salvando…" : "Salvar"}
      </Button>
      {atual ? (
        <Confirmar
          titulo="Tirar esse horário?"
          texto="Ele sai da locomoção da viagem."
          confirmar="Tirar"
          aoConfirmar={() => excluir.mutate(atual.id, { onSuccess: voltar })}
          gatilho={
            <Button type="button" variant="perigo" tamanho="grande" disabled={excluir.isPending}>
              Tirar horário
            </Button>
          }
        />
      ) : null}
    </form>
  );
}
