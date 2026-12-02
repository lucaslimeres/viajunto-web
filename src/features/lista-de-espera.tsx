import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input, MensagemErro } from "@/components/ui/input";
import { ApiError, api, mensagemErro } from "@/lib/api";

const esquema = z.object({
  email: z.string().trim().min(1, "Informe seu e-mail.").pipe(z.email("Esse e-mail não parece certo.")),
  site: z.string().optional(),
});

type Dados = z.infer<typeof esquema>;

/** Waitlist sign-up ("Quero testar"). Sends POST /lista-de-espera; see lib/tipos.ts. */
export function FormListaDeEspera({ origem = "landing" }: { origem?: string }) {
  const form = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: { email: "", site: "" } });
  const envio = useMutation({
    mutationFn: (dados: Dados) => api.entrarNaListaDeEspera({ email: dados.email, origem, site: dados.site ?? "" }),
  });

  if (envio.isSuccess) {
    return (
      <p role="status" className="rounded-2xl bg-piscina-claro px-6 py-4 font-bold text-tinta-piscina">
        Pronto! Avisamos você quando abrir.
      </p>
    );
  }

  const erroCampo = form.formState.errors.email?.message;
  const indisponivel = envio.error instanceof ApiError && envio.error.codigo === "api_indisponivel";
  const erroEnvio = envio.isError ? (indisponivel ? "A lista de espera abre em breve. Volte daqui a alguns dias!" : mensagemErro(envio.error)) : undefined;

  return (
    <form noValidate onSubmit={form.handleSubmit((dados) => envio.mutate(dados))} className="w-full max-w-xl">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="min-w-0 flex-1">
          <label htmlFor="lista-email" className="sr-only">
            Seu e-mail
          </label>
          <Input
            id="lista-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="seu@email.com"
            aria-invalid={erroCampo ? true : undefined}
            aria-describedby={erroCampo ? "lista-email-erro" : undefined}
            {...form.register("email")}
          />
        </div>
        {/* Honeypot: hidden from people and screen readers, bots fill it. */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor="lista-site">Site</label>
          <input id="lista-site" type="text" tabIndex={-1} autoComplete="off" {...form.register("site")} />
        </div>
        <Button type="submit" tamanho="grande" disabled={envio.isPending}>
          {envio.isPending ? "Enviando…" : "Quero testar"}
        </Button>
      </div>
      <MensagemErro id="lista-email-erro">{erroCampo ?? erroEnvio}</MensagemErro>
      <p className="mt-3 text-sm text-texto-3">Usamos seu e-mail só para avisar quando o Viajunto abrir. Nada de spam.</p>
    </form>
  );
}
