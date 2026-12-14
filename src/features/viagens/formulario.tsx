import { zodResolver } from "@hookform/resolvers/zod";
import { type ReactNode, useState } from "react";
import { useForm } from "react-hook-form";
import { Aviso, Campo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { esquemaViagem, type FormViagem } from "@/lib/esquemas";
import type { EntradaDestino } from "@/lib/tipos";
import { type DestinoEscolhido, EscolherDestinos } from "./lugares";

const VAZIO: FormViagem = { nome: "", dataIda: "", dataVolta: "" };

/**
 * Nome, destinos e datas: criar e editar usam o mesmo formulário (como no app). Os destinos vêm da
 * lista e podem ficar para depois. `destinos` só vai para a API quando a pessoa mexeu neles, para não
 * apagar o texto de uma viagem antiga.
 */
export function FormularioViagem({
  inicial = VAZIO,
  destinosIniciais = [],
  destinoAntigo,
  tituloBotao,
  enviando,
  erro,
  aoEnviar,
  extras,
  depois,
}: {
  inicial?: FormViagem;
  destinosIniciais?: DestinoEscolhido[];
  /** O texto do destino de uma viagem de antes da lista, para a pessoa saber o que escolher. */
  destinoAntigo?: string;
  tituloBotao: string;
  enviando: boolean;
  /** Texto do erro, ou um elemento pronto (como o aviso do limite do plano). */
  erro: ReactNode;
  aoEnviar: (dados: FormViagem & { destinos?: EntradaDestino[] }) => void;
  extras?: ReactNode;
  /** Campos a mais, depois das datas (ex.: os parceiros de viagem da viagem nova). */
  depois?: ReactNode;
}) {
  const form = useForm<FormViagem>({ resolver: zodResolver(esquemaViagem), defaultValues: inicial });
  const [destinos, setDestinos] = useState(destinosIniciais);
  const [mexeu, setMexeu] = useState(false);
  const e = form.formState.errors;
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((dados) => aoEnviar(mexeu ? { ...dados, destinos: destinos.map(({ lugarId, sessao }) => ({ lugarId, sessao })) } : dados))}
      className="flex flex-col gap-5"
    >
      <Campo rotulo="Nome da viagem" placeholder="Ex.: Carnaval 2027" maxLength={60} erro={e.nome?.message} {...form.register("nome")} />
      {destinoAntigo && !destinos.length ? (
        <p className="rounded-2xl bg-areia px-4 py-3 text-sm text-texto-2">
          Hoje o destino está como "{destinoAntigo}". Escolha as cidades na lista para completar.
        </p>
      ) : null}
      <EscolherDestinos
        valor={destinos}
        aoMudar={(d) => {
          setDestinos(d);
          setMexeu(true);
        }}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo rotulo="Ida" type="date" erro={e.dataIda?.message} {...form.register("dataIda")} />
        <Campo rotulo="Volta" type="date" erro={e.dataVolta?.message} {...form.register("dataVolta")} />
      </div>
      {depois}
      {typeof erro === "string" ? <Aviso>{erro}</Aviso> : erro}
      <Button type="submit" tamanho="grande" disabled={enviando} className="mt-2">
        {enviando ? "Salvando…" : tituloBotao}
      </Button>
      {extras}
    </form>
  );
}
