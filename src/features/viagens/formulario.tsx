import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { Aviso, Campo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { esquemaViagem, type FormViagem } from "@/lib/esquemas";
import type { DadosViagem } from "@/lib/tipos";

const VAZIO: FormViagem = { nome: "", destino: "", dataIda: "", dataVolta: "" };

/** Nome, destino e datas: criar e editar usam o mesmo formulário (como no app). */
export function FormularioViagem({
  inicial = VAZIO,
  tituloBotao,
  enviando,
  erro,
  aoEnviar,
  extras,
}: {
  inicial?: FormViagem;
  tituloBotao: string;
  enviando: boolean;
  /** Texto do erro, ou um elemento pronto (como o aviso do limite do plano). */
  erro: ReactNode;
  aoEnviar: (dados: DadosViagem) => void;
  extras?: ReactNode;
}) {
  const form = useForm<FormViagem>({ resolver: zodResolver(esquemaViagem), defaultValues: inicial });
  const e = form.formState.errors;
  return (
    <form noValidate onSubmit={form.handleSubmit(aoEnviar)} className="flex flex-col gap-5">
      <Campo rotulo="Nome da viagem" placeholder="Ex.: Carnaval 2027" maxLength={60} erro={e.nome?.message} {...form.register("nome")} />
      <Campo rotulo="Destino" placeholder="Ex.: Ilhabela, SP" maxLength={80} erro={e.destino?.message} {...form.register("destino")} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo rotulo="Ida" type="date" erro={e.dataIda?.message} {...form.register("dataIda")} />
        <Campo rotulo="Volta" type="date" erro={e.dataVolta?.message} {...form.register("dataVolta")} />
      </div>
      {typeof erro === "string" ? <Aviso>{erro}</Aviso> : erro}
      <Button type="submit" tamanho="grande" disabled={enviando} className="mt-2">
        {enviando ? "Salvando…" : tituloBotao}
      </Button>
      {extras}
    </form>
  );
}
