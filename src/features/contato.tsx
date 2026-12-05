import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Aviso, Campo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { MensagemErro } from "@/components/ui/input";
import { Pilulas } from "@/features/viagens/contas";
import { ApiError, api, mensagemErro } from "@/lib/api";
import { EMAIL_CONTATO } from "@/lib/conteudo";
import type { AssuntoContato } from "@/lib/tipos";

/** Mesmos limites da API (POST /contato). */
const esquema = z.object({
  nome: z.string().trim().min(1, "Diga seu nome.").max(80, "O nome pode ter até 80 letras."),
  email: z.string().trim().min(1, "Informe seu e-mail.").pipe(z.email("Esse e-mail não parece certo.")),
  assunto: z.enum(["duvida", "parceria", "imprensa", "outro"]),
  mensagem: z.string().trim().min(10, "Conta um pouco mais: pelo menos 10 letras.").max(2000, "A mensagem pode ter até 2.000 letras."),
  site: z.string().optional(),
});

type Dados = z.infer<typeof esquema>;

const ASSUNTOS: { valor: AssuntoContato; titulo: string }[] = [
  { valor: "duvida", titulo: "Dúvida" },
  { valor: "parceria", titulo: "Parceria" },
  { valor: "imprensa", titulo: "Imprensa" },
  { valor: "outro", titulo: "Outro assunto" },
];

/** Formulário "Fale com a gente": a API manda por e-mail para a equipe, que responde direto para a pessoa. */
export function FormContato() {
  const form = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: { nome: "", email: "", assunto: "duvida", mensagem: "", site: "" } });
  const envio = useMutation({ mutationFn: (d: Dados) => api.enviarContato({ ...d, site: d.site ?? "" }) });
  const e = form.formState.errors;

  if (envio.isSuccess) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 rounded-3xl bg-piscina-claro px-6 py-8 text-center text-tinta-piscina">
        <p className="text-xl font-bold">Mensagem enviada!</p>
        <p>A gente responde no seu e-mail assim que der.</p>
        <Button
          variant="texto"
          onClick={() => {
            form.reset();
            envio.reset();
          }}
        >
          Mandar outra mensagem
        </Button>
      </div>
    );
  }

  const indisponivel = envio.error instanceof ApiError && envio.error.codigo === "api_indisponivel";
  const erroEnvio = envio.isError ? (indisponivel ? `O formulário abre em breve. Até lá, escreva para ${EMAIL_CONTATO}.` : mensagemErro(envio.error)) : null;

  return (
    <form noValidate onSubmit={form.handleSubmit((d) => envio.mutate(d))} className="flex w-full flex-col gap-5 text-left">
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo rotulo="Nome" autoComplete="name" maxLength={80} erro={e.nome?.message} {...form.register("nome")} />
        <Campo rotulo="E-mail" type="email" autoComplete="email" inputMode="email" placeholder="seu@email.com" erro={e.email?.message} {...form.register("email")} />
      </div>
      <Controller control={form.control} name="assunto" render={({ field }) => <Pilulas rotulo="Assunto" opcoes={ASSUNTOS} valor={field.value} aoMudar={field.onChange} />} />
      <div>
        <label htmlFor="contato-mensagem" className="mb-2 block font-bold text-grafite">
          Mensagem
        </label>
        <textarea
          id="contato-mensagem"
          rows={5}
          maxLength={2000}
          placeholder="Conta pra gente: dúvida, ideia de parceria, pauta…"
          aria-invalid={!!e.mensagem}
          aria-describedby={e.mensagem ? "contato-mensagem-erro" : undefined}
          className="w-full rounded-2xl border-[1.5px] border-borda-forte bg-white px-4 py-3 text-base text-grafite placeholder:text-texto-3 focus:border-grafite focus:outline-none aria-invalid:border-link"
          {...form.register("mensagem")}
        />
        <MensagemErro id="contato-mensagem-erro">{e.mensagem?.message}</MensagemErro>
      </div>
      {/* Campo escondido contra robôs: ninguém vê, robô preenche. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="contato-site">Site</label>
        <input id="contato-site" type="text" tabIndex={-1} autoComplete="off" {...form.register("site")} />
      </div>
      <Aviso>{erroEnvio}</Aviso>
      <Button type="submit" tamanho="grande" disabled={envio.isPending} className="self-start">
        {envio.isPending ? "Enviando…" : "Enviar mensagem"}
      </Button>
      <p className="text-sm text-texto-3">Usamos seus dados só para responder. Nada de spam.</p>
    </form>
  );
}
