import { createFileRoute } from "@tanstack/react-router";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useBloqueados, useDesbloquear } from "@/lib/consultas";

export const Route = createFileRoute("/bloqueados")({
  component: () => (
    <AreaLogada>
      <Bloqueados />
    </AreaLogada>
  ),
});

function Bloqueados() {
  const lista = useBloqueados();
  const desbloquear = useDesbloquear();
  return (
    <Pagina>
      <Voltar to="/perfil" rotulo="Seu perfil" />
      <h1 className="font-display mb-2 text-4xl leading-tight">Pessoas bloqueadas</h1>
      <p className="mb-6 text-texto-2">Quem você bloqueia não entra nas viagens que você organiza, e o nome fica escondido para você.</p>
      <Aviso>{lista.isError ? mensagemErro(lista.error) : desbloquear.isError ? mensagemErro(desbloquear.error) : null}</Aviso>
      {lista.isPending ? <Carregando /> : null}
      {lista.data?.length === 0 ? <p className="text-texto-3">Você não bloqueou ninguém.</p> : null}
      <ul className="flex flex-col gap-3">
        {lista.data?.map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-borda bg-white px-4 py-3">
            <Avatar nome={p.nome} />
            <p className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]">{p.nome}</p>
            <Button variant="texto" tamanho="pequeno" disabled={desbloquear.isPending && desbloquear.variables === p.id} onClick={() => desbloquear.mutate(p.id)}>
              Desbloquear
            </Button>
          </li>
        ))}
      </ul>
    </Pagina>
  );
}
