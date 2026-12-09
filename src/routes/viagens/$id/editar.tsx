import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { FormularioViagem } from "@/features/viagens/formulario";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useEditarViagem, useExcluirViagem, useViagem } from "@/lib/consultas";

export const Route = createFileRoute("/viagens/$id/editar")({
  component: () => (
    <AreaLogada>
      <EditarViagem />
    </AreaLogada>
  ),
});

function EditarViagem() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const viagem = useViagem(id);
  const editar = useEditarViagem(id);
  const excluir = useExcluirViagem(id);

  if (viagem.isError)
    return (
      <Pagina>
        <Aviso>{mensagemErro(viagem.error)}</Aviso>
      </Pagina>
    );
  if (!viagem.data) return <Carregando />;
  const v = viagem.data;

  return (
    <Pagina>
      <Voltar to="/viagens/$id" params={{ id }} rotulo={v.nome} />
      <h1 className="font-display mb-8 text-4xl leading-tight">Editar viagem</h1>
      <FormularioViagem
        inicial={{ nome: v.nome, dataIda: v.dataIda, dataVolta: v.dataVolta }}
        destinosIniciais={(v.destinos ?? []).map((d) => ({ lugarId: d.lugarId, nome: d.nome }))}
        destinoAntigo={v.destinos?.length || v.destino === "A definir" ? undefined : v.destino}
        tituloBotao="Salvar"
        enviando={editar.isPending}
        erro={editar.isError ? mensagemErro(editar.error) : excluir.isError ? mensagemErro(excluir.error) : null}
        aoEnviar={(dados) => editar.mutate(dados, { onSuccess: () => void navigate({ to: "/viagens/$id", params: { id } }) })}
        // Só quem criou exclui (numa API antiga, quem organiza).
        extras={
          (v.principal ?? v.papel === "organizador") ? (
          <Confirmar
            titulo="Excluir a viagem?"
            texto={`"${v.nome}" some para todo mundo do grupo. Não dá para desfazer.`}
            confirmar="Excluir"
            aoConfirmar={() => excluir.mutate(undefined, { onSuccess: () => void navigate({ to: "/viagens", replace: true }) })}
            gatilho={
              <Button type="button" variant="perigo" tamanho="grande" disabled={excluir.isPending}>
                Excluir viagem
              </Button>
            }
          />
          ) : undefined
        }
      />
    </Pagina>
  );
}
