import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { MensagemErro } from "@/components/ui/input";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useRoteiro, useSalvarDia } from "@/lib/consultas";
import { diaCurto } from "@/lib/datas";
import { esquemaDia, type FormDia } from "@/lib/esquemas";
import type { DiaRoteiro } from "@/lib/tipos";

/** Título e aviso de um dia do roteiro. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/dia")({
  validateSearch: z.object({ data: z.string().catch("") }),
  component: () => (
    <AreaLogada>
      <EditarDia />
    </AreaLogada>
  ),
});

function EditarDia() {
  const { id } = Route.useParams();
  const { data } = Route.useSearch();
  const roteiro = useRoteiro(id);
  const voltar = <Voltar to="/viagens/$id/roteiro" params={{ id }} search={{ dia: data }} rotulo="Roteiro" />;
  if (roteiro.error)
    return (
      <Pagina>
        {voltar}
        <Aviso>{mensagemErro(roteiro.error)}</Aviso>
      </Pagina>
    );
  if (!roteiro.data) return <Carregando />;
  const dia = roteiro.data.dias.find((d) => d.data === data);
  return (
    <Pagina>
      {voltar}
      {dia ? <Formulario id={id} dia={dia} /> : <Aviso>Esse dia não está no roteiro.</Aviso>}
    </Pagina>
  );
}

function Formulario({ id, dia }: { id: string; dia: DiaRoteiro }) {
  const navigate = useNavigate();
  const salvar = useSalvarDia(id);
  const idAviso = useId();
  const form = useForm<FormDia>({ resolver: zodResolver(esquemaDia), defaultValues: { titulo: dia.titulo ?? "", aviso: dia.aviso ?? "" } });
  const e = form.formState.errors;
  return (
    <>
      <h1 className="font-display mb-8 text-4xl leading-tight">{diaCurto(dia.data)}</h1>
      <form
        noValidate
        onSubmit={form.handleSubmit((f) =>
          salvar.mutate(
            { data: dia.data, titulo: f.titulo.trim() || null, aviso: f.aviso.trim() || null },
            { onSuccess: () => void navigate({ to: "/viagens/$id/roteiro", params: { id }, search: { dia: dia.data } }) },
          ),
        )}
        className="flex flex-col gap-5"
      >
        <Campo rotulo="Título do dia" placeholder="Ex.: Praia e primeiro bloco" maxLength={60} erro={e.titulo?.message} {...form.register("titulo")} />
        <div>
          <label htmlFor={idAviso} className="mb-2 block font-bold text-grafite">
            Aviso do dia (opcional)
          </label>
          <textarea
            id={idAviso}
            rows={4}
            maxLength={200}
            placeholder="Ex.: A galera combinou de ir de listrado."
            aria-invalid={!!e.aviso}
            className="w-full rounded-2xl border-[1.5px] border-borda-forte bg-white px-4 py-3 text-base text-grafite placeholder:text-texto-3 focus:border-grafite focus:outline-none aria-invalid:border-link"
            {...form.register("aviso")}
          />
          <MensagemErro>{e.aviso?.message}</MensagemErro>
        </div>
        <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
        <Button type="submit" tamanho="grande" disabled={salvar.isPending}>
          Salvar dia
        </Button>
      </form>
    </>
  );
}
