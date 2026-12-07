import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando, Confirmar } from "@/components/ui/app";
import { ErroOuPlano } from "@/features/viagens/planos";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Marcar } from "@/features/viagens/contas";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useExcluirGrupo, useGrupos, useSalvarGrupo, useViagem } from "@/lib/consultas";
import type { GrupoConsumo, Membro } from "@/lib/tipos";

export const Route = createFileRoute("/viagens/$id/grupo")({
  validateSearch: z.object({ grupoId: z.string().optional().catch(undefined) }),
  component: () => (
    <AreaLogada>
      <TelaGrupo />
    </AreaLogada>
  ),
});

function TelaGrupo() {
  const { id } = Route.useParams();
  const { grupoId } = Route.useSearch();
  const viagem = useViagem(id);
  const grupos = useGrupos(id);
  const erro = viagem.error ?? grupos.error;
  const grupo = grupoId ? grupos.data?.find((g) => g.id === grupoId) : undefined;
  return (
    <Pagina>
      <Voltar to="/viagens/$id/grupos" params={{ id }} rotulo="Grupos" />
      {erro ? (
        <Aviso>{mensagemErro(erro)}</Aviso>
      ) : !viagem.data || !grupos.data ? (
        <Carregando />
      ) : grupoId && !grupo ? (
        <Aviso>Esse grupo não existe mais.</Aviso>
      ) : (
        <Formulario key={grupoId ?? "novo"} viagemId={id} membros={viagem.data.membros} grupo={grupo} />
      )}
    </Pagina>
  );
}

function Formulario({ viagemId, membros, grupo }: { viagemId: string; membros: Membro[]; grupo?: GrupoConsumo }) {
  const navigate = useNavigate();
  const salvar = useSalvarGrupo(viagemId, grupo?.id);
  const excluir = useExcluirGrupo(viagemId);
  const [nome, setNome] = useState(grupo?.nome ?? "");
  const [escolhidos, setEscolhidos] = useState<string[]>(grupo?.membros ?? []);
  const [enviou, setEnviou] = useState(false);
  const erroNome = !nome.trim() ? "Dê um nome para o grupo, como Quem bebe." : undefined;
  const erroMembros = !escolhidos.length ? "Escolha quem está no grupo." : undefined;
  const voltar = () => void navigate({ to: "/viagens/$id/grupos", params: { id: viagemId } });

  return (
    <>
      <h1 className="font-display mb-8 text-4xl leading-tight">{grupo ? "Editar grupo" : "Novo grupo"}</h1>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setEnviou(true);
          if (!erroNome && !erroMembros) salvar.mutate({ nome: nome.trim(), membros: escolhidos }, { onSuccess: voltar });
        }}
        className="flex flex-col gap-6"
      >
        <Campo rotulo="Nome do grupo" placeholder="Quem bebe" maxLength={30} value={nome} onChange={(e) => setNome(e.target.value)} erro={enviou ? erroNome : undefined} />
        <fieldset>
          <legend className="mb-1 font-bold">Quem está no grupo</legend>
          {membros.map((m) => (
            <Marcar
              key={m.id}
              rotulo={m.voce ? `${m.nome} (você)` : m.nome}
              valor={escolhidos.includes(m.id)}
              aoMudar={(v) => setEscolhidos((atual) => (v ? [...atual, m.id] : atual.filter((u) => u !== m.id)))}
            />
          ))}
        </fieldset>
        {enviou && erroMembros ? <Aviso>{erroMembros}</Aviso> : null}
        <ErroOuPlano erro={salvar.isError ? salvar.error : null} viagemId={viagemId} />
        <Button type="submit" tamanho="grande" disabled={salvar.isPending}>
          Salvar grupo
        </Button>
      </form>
      {grupo ? (
        <div className="mt-6 flex flex-col items-center">
          <Confirmar
            titulo={`Apagar ${grupo.nome}?`}
            texto="As despesas já lançadas não mudam."
            confirmar="Apagar"
            aoConfirmar={() => excluir.mutate(grupo.id, { onSuccess: voltar })}
            gatilho={<Button variant="texto">Apagar grupo</Button>}
          />
          <Aviso>{excluir.isError ? mensagemErro(excluir.error) : null}</Aviso>
        </div>
      ) : null}
    </>
  );
}
