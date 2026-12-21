import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Camera, ChevronRight, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Campo, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { RecorteFoto } from "@/features/conta/recorte-foto";
import { enviarFotoDePerfil } from "@/features/viagens/envio-fotos";
import type { Recorte } from "@/lib/recorte";
import { Voltar } from "@/features/viagens/voltar";
import { api, mensagemErro } from "@/lib/api";
import { descreverPix } from "@/lib/dinheiro";
import { esquemaNome } from "@/lib/esquemas";
import { useEuAdmin } from "@/lib/consultas";
import { useSessao } from "@/lib/sessao-contexto";
import type { Usuario } from "@/lib/tipos";

export const Route = createFileRoute("/perfil")({
  component: () => (
    <AreaLogada>
      <Perfil />
    </AreaLogada>
  ),
});

function Perfil() {
  const { usuario } = useSessao();
  return usuario ? <FormPerfil usuario={usuario} /> : null;
}

function FormPerfil({ usuario }: { usuario: Usuario }) {
  const { atualizarUsuario, sair, esquecer } = useSessao();
  const navigate = useNavigate();
  const form = useForm({ resolver: zodResolver(esquemaNome), defaultValues: { nome: usuario.nome ?? "" } });
  const salvar = useMutation({
    mutationFn: (nome: string) => api.salvarNome(nome),
    onSuccess: (u) => {
      atualizarUsuario(u);
      form.reset({ nome: u.nome ?? "" });
    },
  });
  // Decisão 45: antes de enviar, a pessoa ajusta o recorte.
  const [paraRecortar, setParaRecortar] = useState<File | null>(null);
  const foto = useMutation({
    mutationFn: (escolha: { arquivo: File; recorte: Recorte } | null) => (escolha ? enviarFotoDePerfil(escolha.arquivo, escolha.recorte) : api.tirarFotoPerfil()),
    onSuccess: atualizarUsuario,
  });
  const excluir = useMutation({
    mutationFn: api.excluirConta,
    // Sai da área logada antes de limpar a sessão; senão a guarda manda para /entrar.
    onSuccess: () => void navigate({ to: "/", replace: true }).then(esquecer),
  });

  return (
    <Pagina>
      <Voltar to="/viagens" rotulo="Suas viagens" />
      <div className="mb-3 flex items-center gap-4">
        <label
          aria-label={usuario.foto ? "Trocar a foto de perfil" : "Pôr uma foto de perfil"}
          aria-busy={foto.isPending}
          className="relative shrink-0 cursor-pointer rounded-full has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-grafite has-[:focus-visible]:ring-offset-2"
        >
          <Avatar nome={usuario.nome ?? "?"} tamanho={72} foto={usuario.foto} />
          <span className="absolute -right-1 -bottom-1 flex size-8 items-center justify-center rounded-full border-[1.5px] border-borda-forte bg-white">
            <Camera aria-hidden className="size-4" />
          </span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={foto.isPending}
            onChange={(e) => {
              const arquivo = e.target.files?.[0];
              e.target.value = "";
              if (arquivo) setParaRecortar(arquivo);
            }}
          />
        </label>
        <RecorteFoto
          arquivo={paraRecortar}
          aoCancelar={() => setParaRecortar(null)}
          aoConfirmar={(recorte) => {
            if (paraRecortar) foto.mutate({ arquivo: paraRecortar, recorte });
            setParaRecortar(null);
          }}
        />
        <div className="min-w-0">
          <h1 className="font-display text-4xl [overflow-wrap:anywhere] leading-tight">{usuario.nome}</h1>
          <p className="text-texto-3 [overflow-wrap:anywhere]">{usuario.email}</p>
        </div>
      </div>
      <div className="mb-8 flex flex-col items-start gap-2">
        {foto.isPending ? <p role="status" className="text-sm text-texto-2">Enviando a foto…</p> : null}
        <Aviso>{foto.isError ? mensagemErro(foto.error) : null}</Aviso>
        {usuario.foto && !foto.isPending ? (
          <Button variant="texto" tamanho="pequeno" onClick={() => foto.mutate(null)}>
            <Trash2 aria-hidden /> Tirar a foto de perfil
          </Button>
        ) : null}
      </div>

      <form noValidate onSubmit={form.handleSubmit((d) => salvar.mutate(d.nome))} className="mb-10 flex flex-col gap-4">
        <Campo rotulo="Nome ou apelido" maxLength={40} erro={form.formState.errors.nome?.message} {...form.register("nome")} />
        <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
        <Button type="submit" variant="grafite" disabled={salvar.isPending} className="self-start">
          {salvar.isSuccess && !form.formState.isDirty ? "Nome salvo" : "Salvar nome"}
        </Button>
      </form>

      <Link to="/parceiros" className="mb-4 flex min-h-11 items-center gap-3 rounded-3xl border border-borda bg-white px-5 py-4 hover:border-borda-forte">
        <span className="flex-1">
          <span className="block font-bold">Parceiros de viagem</span>
          <span className="block text-sm text-texto-3">Quem já viajou com você, para chamar na próxima</span>
        </span>
        <ChevronRight aria-hidden className="size-5 text-texto-3" />
      </Link>

      <Link to="/pagamento" className="mb-4 flex min-h-11 items-center gap-3 rounded-3xl border border-borda bg-white px-5 py-4 hover:border-borda-forte">
        <span className="flex-1">
          <span className="block font-bold">Planos e pagamento</span>
          <span className="block text-sm text-texto-3">Assinatura, cartões e dados de cobrança</span>
        </span>
        <ChevronRight aria-hidden className="size-5 text-texto-3" />
      </Link>

      <AtalhoAdmin />

      <Link to="/pix" className="mb-10 flex min-h-11 items-center gap-3 rounded-3xl border border-borda bg-white px-5 py-4 hover:border-borda-forte">
        <span className="flex-1">
          <span className="block font-bold">Chave Pix</span>
          <span className="block text-sm text-texto-3">{usuario.pix ? descreverPix(usuario.pix) : "Cadastre para receber no acerto"}</span>
        </span>
        <ChevronRight aria-hidden className="size-5 text-texto-3" />
      </Link>

      <div className="flex flex-col gap-3 border-t border-borda pt-8 sm:flex-row sm:flex-wrap">
        <Button asChild variant="contorno">
          <Link to="/bloqueados">Pessoas bloqueadas</Link>
        </Button>
        <Button
          variant="contorno"
          onClick={() => void navigate({ to: "/", replace: true }).then(sair)}
        >
          Sair da conta
        </Button>
        <Confirmar
          titulo="Excluir sua conta?"
          texto="Seus dados são apagados e você sai de todas as viagens. Nas viagens que você organiza, quem entrou primeiro passa a organizar. Não dá para desfazer."
          confirmar="Excluir conta"
          aoConfirmar={() => excluir.mutate()}
          gatilho={
            <Button variant="perigo" disabled={excluir.isPending}>
              Excluir minha conta
            </Button>
          }
        />
      </div>
      {excluir.isError ? <Aviso>{mensagemErro(excluir.error)}</Aviso> : null}

      <p className="mt-10 flex flex-wrap gap-x-5 text-sm">
        <Link to="/suporte" className="inline-flex min-h-11 items-center font-semibold text-texto-2 hover:text-link">
          Ajuda e denúncias
        </Link>
        <Link to="/termos" className="inline-flex min-h-11 items-center font-semibold text-texto-2 hover:text-link">
          Termos de uso
        </Link>
        <Link to="/privacidade" className="inline-flex min-h-11 items-center font-semibold text-texto-2 hover:text-link">
          Política de privacidade
        </Link>
      </p>
    </Pagina>
  );
}

/** Só para a equipe: o painel administrativo. */
function AtalhoAdmin() {
  const eu = useEuAdmin();
  if (!eu.data?.admin) return null;
  return (
    <Link to="/admin" className="mb-4 flex min-h-11 items-center gap-3 rounded-3xl border border-borda bg-white px-5 py-4 hover:border-borda-forte">
      <span className="flex-1">
        <span className="block font-bold">Painel administrativo</span>
        <span className="block text-sm text-texto-3">Números, financeiro, viagens e administradores</span>
      </span>
      <ChevronRight aria-hidden className="size-5 text-texto-3" />
    </Link>
  );
}
