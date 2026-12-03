import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { Pagina } from "@/components/layout";
import { Simbolo } from "@/components/logo";
import { Aviso, Campo, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { api, mensagemErro } from "@/lib/api";
import { esquemaNome } from "@/lib/esquemas";
import { destinoDepoisDoLogin, useSessao } from "@/lib/sessao-contexto";

export const Route = createFileRoute("/nome")({
  component: Nome,
});

/** Primeiro acesso: só o nome ou apelido. */
function Nome() {
  const { estado, usuario, atualizarUsuario, sair } = useSessao();
  const navigate = useNavigate();
  const form = useForm({ resolver: zodResolver(esquemaNome), defaultValues: { nome: "" } });
  const salvar = useMutation({
    mutationFn: (nome: string) => api.salvarNome(nome),
    onSuccess: (u) => {
      atualizarUsuario(u);
      void navigate({ ...destinoDepoisDoLogin(u), replace: true });
    },
  });

  if (estado === "carregando") return <Carregando />;
  if (!usuario) return <Navigate to="/entrar" replace />;
  if (usuario.nome && !salvar.isSuccess) return <Navigate {...destinoDepoisDoLogin(usuario)} replace />;

  return (
    <Pagina>
      <form noValidate onSubmit={form.handleSubmit((d) => salvar.mutate(d.nome))} className="mx-auto flex max-w-md flex-col gap-6">
        <Simbolo className="h-14" />
        <div>
          <h1 className="font-display mb-3 text-4xl leading-tight">Como a galera te chama?</h1>
          <p className="text-lg text-texto-2">É o nome que aparece para quem viaja com você. Pode ser apelido.</p>
        </div>
        <Campo rotulo="Nome ou apelido" placeholder="Ex.: Ana, Lu, Pedrão" autoComplete="nickname" autoFocus maxLength={40} erro={form.formState.errors.nome?.message} {...form.register("nome")} />
        <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
        <Button type="submit" tamanho="grande" disabled={salvar.isPending}>
          Continuar
        </Button>
        <Button type="button" variant="texto" onClick={() => void sair()}>
          Usar outro e-mail
        </Button>
      </form>
    </Pagina>
  );
}
