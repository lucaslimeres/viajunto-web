import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ErroOuPlano } from "@/features/viagens/planos";
import { Pagina } from "@/components/layout";
import { AreaLogada } from "@/features/conta/area-logada";
import { FormularioViagem } from "@/features/viagens/formulario";
import { Voltar } from "@/features/viagens/voltar";
import { useCriarViagem } from "@/lib/consultas";

export const Route = createFileRoute("/viagens/nova")({
  component: () => (
    <AreaLogada>
      <NovaViagem />
    </AreaLogada>
  ),
});

function NovaViagem() {
  const criar = useCriarViagem();
  const navigate = useNavigate();
  return (
    <Pagina>
      <Voltar to="/viagens" rotulo="Suas viagens" />
      <h1 className="font-display mb-3 text-4xl leading-tight">Nova viagem</h1>
      <p className="mb-8 text-lg text-texto-2">O básico para chamar a galera. Dá para mudar depois.</p>
      <FormularioViagem
        tituloBotao="Criar viagem"
        enviando={criar.isPending}
        erro={criar.isError ? <ErroOuPlano erro={criar.error} /> : null}
        aoEnviar={(dados) =>
          criar.mutate(dados, { onSuccess: (v) => void navigate({ to: "/viagens/$id/convidar", params: { id: v.id }, search: { nova: true }, replace: true }) })
        }
      />
    </Pagina>
  );
}
