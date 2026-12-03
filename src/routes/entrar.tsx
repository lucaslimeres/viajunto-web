import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Simbolo } from "@/components/logo";
import { Aviso, Campo, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { api, mensagemErro } from "@/lib/api";
import { destinoDepoisDoLogin, useSessao } from "@/lib/sessao-contexto";

export const Route = createFileRoute("/entrar")({
  component: Entrar,
});

const esquema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "Esse e-mail não parece certo. Confira e tente de novo." })),
});

/** Login sem senha, igual ao app: e-mail → código de 6 números. */
function Entrar() {
  const { estado, usuario } = useSessao();
  const [email, setEmail] = useState<string | null>(null);

  if (estado === "carregando") return <Carregando />;
  if (usuario) return <Navigate {...destinoDepoisDoLogin(usuario)} replace />;

  return (
    <Pagina>
      <div className="mx-auto max-w-md">
        <Simbolo className="mb-6 h-14" />
        {email ? <PassoCodigo email={email} aoTrocar={() => setEmail(null)} /> : <PassoEmail aoEnviar={setEmail} />}
      </div>
    </Pagina>
  );
}

function PassoEmail({ aoEnviar }: { aoEnviar: (email: string) => void }) {
  const form = useForm<z.input<typeof esquema>, unknown, z.output<typeof esquema>>({ resolver: zodResolver(esquema), defaultValues: { email: "" } });
  const pedir = useMutation({ mutationFn: (email: string) => api.pedirCodigo(email), onSuccess: (_r, email) => aoEnviar(email) });

  return (
    <form noValidate onSubmit={form.handleSubmit((d) => pedir.mutate(d.email))} className="flex flex-col gap-6">
      <div>
        <h1 className="font-display mb-3 text-4xl leading-tight sm:text-5xl">A viagem do grupo, num lugar só.</h1>
        <p className="text-lg text-texto-2">Entre com seu e-mail. A gente manda um código de 6 números, sem senha.</p>
      </div>
      <Campo
        rotulo="Seu e-mail"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="voce@email.com"
        erro={form.formState.errors.email?.message}
        {...form.register("email")}
      />
      <Aviso>{pedir.isError ? mensagemErro(pedir.error) : null}</Aviso>
      <Button type="submit" tamanho="grande" disabled={pedir.isPending}>
        {pedir.isPending ? "Enviando…" : "Receber código"}
      </Button>
      <p className="text-center text-sm text-texto-3">
        Ao continuar, você aceita os{" "}
        <Link to="/termos" className="font-semibold text-link underline underline-offset-2">
          Termos de uso
        </Link>{" "}
        e a{" "}
        <Link to="/privacidade" className="font-semibold text-link underline underline-offset-2">
          Política de privacidade
        </Link>
        .
      </p>
    </form>
  );
}

const ESPERA_REENVIO = 30;

function PassoCodigo({ email, aoTrocar }: { email: string; aoTrocar: () => void }) {
  const { concluirLogin } = useSessao();
  const navigate = useNavigate();
  const [codigo, setCodigo] = useState("");
  const [espera, setEspera] = useState(ESPERA_REENVIO);
  const [reenviado, setReenviado] = useState(false);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((e) => e - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  const entrar = useMutation({
    mutationFn: (c: string) => api.entrar(email, c),
    onSuccess: (s) => {
      concluirLogin(s);
      void navigate({ ...destinoDepoisDoLogin(s.usuario), replace: true });
    },
  });
  const reenviar = useMutation({
    mutationFn: () => api.pedirCodigo(email),
    onSuccess: () => {
      setEspera(ESPERA_REENVIO);
      setReenviado(true);
      setCodigo("");
      entrar.reset();
    },
  });

  function mudar(texto: string) {
    const limpo = texto.replace(/\D/g, "").slice(0, 6);
    setCodigo(limpo);
    if (limpo.length === 6 && !entrar.isPending) entrar.mutate(limpo);
  }

  const erro = entrar.error ?? reenviar.error;
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (codigo.length === 6) entrar.mutate(codigo);
      }}
      className="flex flex-col gap-6"
    >
      <div>
        <h1 className="font-display mb-3 text-4xl leading-tight">Digite o código</h1>
        <p className="text-lg text-texto-2">
          Mandamos 6 números para <strong className="text-grafite">{email}</strong>. Confira também o spam.
        </p>
      </div>
      <div>
        <label htmlFor="codigo" className="sr-only">
          Código de 6 números
        </label>
        <input
          id="codigo"
          value={codigo}
          onChange={(e) => mudar(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          autoFocus
          placeholder="000000"
          className="h-18 w-full rounded-2xl border border-[#D9C7B3] bg-white text-center text-4xl font-bold tracking-[0.4em] text-grafite placeholder:text-[#D9C7B3] focus:border-grafite focus:outline-none"
        />
      </div>
      {erro ? <Aviso>{mensagemErro(erro)}</Aviso> : reenviado ? <p className="font-semibold text-tinta-piscina">Código novo enviado.</p> : null}
      <Button type="submit" tamanho="grande" disabled={codigo.length < 6 || entrar.isPending}>
        {entrar.isPending ? "Entrando…" : "Entrar"}
      </Button>
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="texto" onClick={aoTrocar}>
          Trocar e-mail
        </Button>
        <Button type="button" variant="texto" disabled={espera > 0 || reenviar.isPending} onClick={() => reenviar.mutate()}>
          {espera > 0 ? `Reenviar código em ${espera}s` : "Reenviar código"}
        </Button>
      </div>
    </form>
  );
}
