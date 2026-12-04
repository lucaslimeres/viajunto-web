import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Plus, Users } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useGrupos, useViagem } from "@/lib/consultas";

/** Grupos de consumo ("Quem bebe"), para dividir uma despesa só entre eles. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/grupos")({
  component: () => (
    <AreaLogada>
      <TelaGrupos />
    </AreaLogada>
  ),
});

function TelaGrupos() {
  const { id } = Route.useParams();
  const grupos = useGrupos(id);
  const viagem = useViagem(id);
  const nomes = new Map(viagem.data?.membros.map((m) => [m.id, m.voce ? "você" : m.nome]));
  return (
    <Pagina>
      <Voltar to="/viagens/$id/contas" params={{ id }} rotulo="Contas" />
      <h1 className="font-display mb-3 text-4xl leading-tight">Nem todo mundo bebe, né?</h1>
      <p className="mb-6 text-texto-2">Monte grupos como “Quem bebe” e, na despesa, divida só entre eles.</p>
      <Button asChild className="mb-6">
        <Link to="/viagens/$id/grupo" params={{ id }} search={{}}>
          <Plus aria-hidden /> Novo grupo
        </Link>
      </Button>
      {grupos.isError ? (
        <Aviso>{mensagemErro(grupos.error)}</Aviso>
      ) : !grupos.data ? (
        <Carregando />
      ) : grupos.data.length ? (
        <ul className="flex flex-col gap-3">
          {grupos.data.map((g) => (
            <li key={g.id}>
              <Link
                to="/viagens/$id/grupo"
                params={{ id }}
                search={{ grupoId: g.id }}
                aria-label={`Editar ${g.nome}`}
                className="flex items-center gap-3 rounded-2xl border border-borda bg-white px-4 py-3 hover:border-borda-forte"
              >
                <Users aria-hidden className="size-5" />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">
                    {g.nome} ({g.membros.length})
                  </span>
                  <span className="block text-sm text-texto-3">{g.membros.map((u) => nomes.get(u)).filter(Boolean).join(", ")}</span>
                </span>
                <ChevronRight aria-hidden className="size-5 text-texto-3" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-texto-3">Nenhum grupo ainda.</p>
      )}
    </Pagina>
  );
}
