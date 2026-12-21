import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Marcar } from "@/features/viagens/escolha";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { esquemaQuarto, MAX_NOME_QUARTO } from "@/lib/configuracao";
import { useAcomodacoes, useExcluirQuarto, useSalvarQuarto } from "@/lib/consultas";
import { errosDe } from "@/lib/esquemas";
import type { Acomodacao, PessoaQuarto, Quarto, Quartos } from "@/lib/tipos";

/** Criar (sem `quartoId`) ou mudar um quarto da acomodação (decisão 45): o nome, quantos cabem e quem dorme nele. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/quarto")({
  validateSearch: z.object({ acomodacaoId: z.string().catch(""), quartoId: z.string().optional().catch(undefined) }),
  component: () => (
    <AreaLogada>
      <TelaQuarto />
    </AreaLogada>
  ),
});

function TelaQuarto() {
  const { id } = Route.useParams();
  const { acomodacaoId, quartoId } = Route.useSearch();
  const consulta = useAcomodacoes(id);
  const a = consulta.data?.acomodacoes.find((x) => x.id === acomodacaoId);
  const quarto = quartoId ? a?.quartos?.lista.find((q) => q.id === quartoId) : undefined;
  return (
    <Pagina>
      <Voltar to="/viagens/$id/acomodacao" params={{ id }} rotulo="Acomodação" />
      {consulta.isError && !consulta.data ? (
        <Aviso>{mensagemErro(consulta.error)}</Aviso>
      ) : !consulta.data ? (
        <Carregando />
      ) : !a ? (
        <Aviso>Essa hospedagem não existe mais.</Aviso>
      ) : !a.quartos ? (
        <Aviso>Essa hospedagem não tem quartos.</Aviso>
      ) : quartoId && !quarto ? (
        <Aviso>Esse quarto não existe mais.</Aviso>
      ) : (
        <Formulario key={quartoId ?? "novo"} viagemId={id} a={a} q={a.quartos} quarto={quarto} organiza={consulta.data.podeEditar} />
      )}
    </Pagina>
  );
}

function Formulario({ viagemId, a, q, quarto, organiza }: { viagemId: string; a: Acomodacao; q: Quartos; quarto?: Quarto; organiza: boolean }) {
  const navigate = useNavigate();
  const salvar = useSalvarQuarto(viagemId);
  const excluir = useExcluirQuarto(viagemId);
  const [nome, setNome] = useState(quarto?.nome ?? "");
  const [vagas, setVagas] = useState(quarto?.vagas ? String(quarto.vagas) : "");
  const todos: (PessoaQuarto & { onde: string | null })[] = [
    ...q.semQuarto.map((p) => ({ ...p, onde: null })),
    ...q.lista.flatMap((x) => x.pessoas.map((p) => ({ ...p, onde: x.id === quarto?.id ? null : x.nome }))),
  ];
  const eu = todos.find((p) => p.voce);
  // Quem cria o próprio quarto no hotel já entra nele.
  const [marcados, setMarcados] = useState<Set<string>>(() => new Set(quarto ? quarto.pessoas.map((p) => p.usuarioId) : !organiza && eu ? [eu.usuarioId] : []));
  const [enviou, setEnviou] = useState(false);
  const validacao = esquemaQuarto.safeParse({ nome, vagas });
  const erros = enviou ? errosDe(validacao) : {};
  const ordem = [...todos].sort((x, y) => Number(y.voce) - Number(x.voce) || Number(x.onde !== null) - Number(y.onde !== null));
  /** Na casa, quem organiza põe as pessoas; quem não organiza nem chega aqui. */
  const escolhePessoas = q.quemCria === "todos" || organiza;
  const voltar = () => void navigate({ to: "/viagens/$id/acomodacao", params: { id: viagemId } });

  function marcar(usuarioId: string, sim: boolean) {
    setMarcados((atual) => {
      const novo = new Set(atual);
      if (sim) novo.add(usuarioId);
      else novo.delete(usuarioId);
      return novo;
    });
  }

  return (
    <>
      <h1 className="font-display text-4xl leading-tight">{quarto ? "Editar quarto" : "Novo quarto"}</h1>
      <p className="mb-8 text-texto-2">{a.nome}</p>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setEnviou(true);
          if (!validacao.success) return;
          const dados = { nome: validacao.data.nome || null, vagas: validacao.data.vagas ? Number(validacao.data.vagas) : null, ...(escolhePessoas ? { pessoas: [...marcados] } : {}) };
          salvar.mutate({ acomodacaoId: a.id, quartoId: quarto?.id, dados }, { onSuccess: voltar });
        }}
        className="flex flex-col gap-6"
      >
        <Campo rotulo="Nome do quarto (opcional)" placeholder={q.quemCria === "todos" ? "Quarto 204" : "Suíte do casal"} maxLength={MAX_NOME_QUARTO} value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} />
        <Campo rotulo="Quantas pessoas cabem (opcional)" placeholder="2" inputMode="numeric" maxLength={2} value={vagas} onChange={(e) => setVagas(e.target.value)} erro={erros.vagas} />
        {escolhePessoas ? (
          <fieldset>
            <legend className="font-display text-xl">Quem dorme aqui</legend>
            <p className="mb-2 text-sm text-texto-3">Quem já está em outro quarto passa para esse.</p>
            {ordem.map((p) => (
              <Marcar key={p.usuarioId} rotulo={p.voce ? `${p.nome} (você)` : p.nome} ajuda={p.onde ? `Agora em: ${p.onde}` : undefined} valor={marcados.has(p.usuarioId)} aoMudar={(sim) => marcar(p.usuarioId, sim)} />
            ))}
          </fieldset>
        ) : null}
        <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
        <Button type="submit" tamanho="grande" disabled={salvar.isPending}>
          {quarto ? "Salvar quarto" : "Criar quarto"}
        </Button>
      </form>
      {quarto ? (
        <div className="mt-6">
          <Confirmar
            gatilho={
              <Button variant="texto">
                <Trash2 aria-hidden /> Apagar quarto
              </Button>
            }
            titulo={`Apagar ${quarto.nome}?`}
            texto={quarto.pessoas.length ? "Quem está nele fica sem quarto." : "O quarto sai da lista."}
            confirmar="Apagar"
            aoConfirmar={() => excluir.mutate({ acomodacaoId: a.id, quartoId: quarto.id }, { onSuccess: voltar })}
          />
          <Aviso>{excluir.isError ? mensagemErro(excluir.error) : null}</Aviso>
        </div>
      ) : null}
    </>
  );
}
