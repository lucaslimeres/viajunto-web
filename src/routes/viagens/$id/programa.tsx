import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Escolha, Marcar } from "@/features/viagens/escolha";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useExcluirItem, useRoteiro, useSalvarItem, useViagem } from "@/lib/consultas";
import { diaCurto } from "@/lib/datas";
import { esquemaItem, paraDadosItem, TIPOS_ROTEIRO, type FormItem } from "@/lib/esquemas";
import type { ItemRoteiro } from "@/lib/tipos";

/** Novo programa (`?data=`) ou edição (`?itemId=`). Igual ao app. */
export const Route = createFileRoute("/viagens/$id/programa")({
  validateSearch: z.object({ data: z.string().optional().catch(undefined), itemId: z.string().optional().catch(undefined) }),
  component: () => (
    <AreaLogada>
      <Programa />
    </AreaLogada>
  ),
});

function Programa() {
  const { id } = Route.useParams();
  const { data, itemId } = Route.useSearch();
  const viagem = useViagem(id);
  const roteiro = useRoteiro(id);
  const voltar = <Voltar to="/viagens/$id/roteiro" params={{ id }} search={{ dia: data }} rotulo="Roteiro" />;
  const erro = viagem.error ?? roteiro.error;
  if (erro)
    return (
      <Pagina>
        {voltar}
        <Aviso>{mensagemErro(erro)}</Aviso>
      </Pagina>
    );
  if (!viagem.data || !roteiro.data) return <Carregando />;
  const item = itemId ? roteiro.data.dias.flatMap((d) => d.itens).find((i) => i.id === itemId) : undefined;
  if (itemId && !item)
    return (
      <Pagina>
        {voltar}
        <Aviso>Esse programa não está mais no roteiro.</Aviso>
      </Pagina>
    );
  const dias = roteiro.data.dias.map((d) => d.data).filter((d) => d >= viagem.data.dataIda && d <= viagem.data.dataVolta);
  return <Formulario id={id} dias={dias} item={item} data={data ?? dias[0] ?? ""} />;
}

function Formulario({ id, dias, item, data }: { id: string; dias: string[]; item?: ItemRoteiro; data: string }) {
  const navigate = useNavigate();
  const salvar = useSalvarItem(id, item?.id);
  const excluir = useExcluirItem(id);
  const form = useForm<FormItem>({
    resolver: zodResolver(esquemaItem),
    defaultValues: item
      ? { data: item.data, hora: item.hora ?? "", titulo: item.titulo, detalhe: item.detalhe ?? "", tipo: item.tipo, opcional: item.opcional }
      : { data, hora: "", titulo: "", detalhe: "", tipo: "passeio", opcional: false },
  });
  const e = form.formState.errors;
  const paraRoteiro = (dia: string) => void navigate({ to: "/viagens/$id/roteiro", params: { id }, search: { dia } });

  return (
    <Pagina>
      <Voltar to="/viagens/$id/roteiro" params={{ id }} search={{ dia: item?.data ?? data }} rotulo="Roteiro" />
      <h1 className="font-display mb-8 text-4xl leading-tight">{item ? "Editar programa" : "Novo programa"}</h1>
      <form noValidate onSubmit={form.handleSubmit((f) => salvar.mutate(paraDadosItem(f), { onSuccess: () => paraRoteiro(f.data) }))} className="flex flex-col gap-6">
        <Campo rotulo="Nome do programa" placeholder="Ex.: Praia do Curral" maxLength={60} erro={e.titulo?.message} {...form.register("titulo")} />
        {dias.length ? (
          <Controller
            control={form.control}
            name="data"
            render={({ field }) => <Escolha rotulo="Dia" opcoes={dias.map((d) => ({ valor: d, titulo: diaCurto(d) }))} valor={field.value} aoMudar={field.onChange} />}
          />
        ) : null}
        <div>
          <Campo rotulo="Hora" type="time" erro={e.hora?.message} {...form.register("hora")} />
          <p className="mt-2 text-sm text-texto-3">Deixe vazio se for o dia todo.</p>
        </div>
        <Campo rotulo="Detalhe (opcional)" placeholder="Ex.: Concentração na praça da Vila" maxLength={120} erro={e.detalhe?.message} {...form.register("detalhe")} />
        <Controller control={form.control} name="tipo" render={({ field }) => <Escolha rotulo="Tipo" opcoes={TIPOS_ROTEIRO} valor={field.value} aoMudar={field.onChange} />} />
        <Controller
          control={form.control}
          name="opcional"
          render={({ field }) => <Marcar rotulo="Programa opcional" ajuda={'Cada pessoa marca "Eu vou", e a galera vê quantos vão.'} valor={field.value} aoMudar={field.onChange} />}
        />
        <Aviso>{salvar.isError ? mensagemErro(salvar.error) : excluir.isError ? mensagemErro(excluir.error) : null}</Aviso>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" tamanho="grande" disabled={salvar.isPending}>
            {item ? "Salvar programa" : "Adicionar ao roteiro"}
          </Button>
          {item ? (
            <Confirmar
              titulo={`Tirar "${item.titulo}" do roteiro?`}
              texto={item.opcional ? 'Quem marcou "Eu vou" perde a marcação.' : "Dá para adicionar de novo depois."}
              confirmar="Tirar"
              aoConfirmar={() => excluir.mutate(item.id, { onSuccess: () => paraRoteiro(item.data) })}
              gatilho={
                <Button type="button" variant="texto" disabled={excluir.isPending}>
                  Tirar do roteiro
                </Button>
              }
            />
          ) : null}
        </div>
      </form>
    </Pagina>
  );
}
