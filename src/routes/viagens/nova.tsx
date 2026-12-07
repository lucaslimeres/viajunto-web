import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { z } from "zod";
import { ErroOuPlano } from "@/features/viagens/planos";
import { Pagina } from "@/components/layout";
import { AreaLogada } from "@/features/conta/area-logada";
import { FormularioViagem } from "@/features/viagens/formulario";
import { Voltar } from "@/features/viagens/voltar";
import { useCriarViagem } from "@/lib/consultas";

export const Route = createFileRoute("/viagens/nova")({
  // `passe`: veio de "Planos e pagamento" para comprar um Passe numa viagem nova. Igual ao app.
  validateSearch: z.object({ passe: z.enum(["viagem", "galera"]).optional().catch(undefined) }),
  component: () => (
    <AreaLogada>
      <NovaViagem />
    </AreaLogada>
  ),
});

function NovaViagem() {
  const { passe } = Route.useSearch();
  const criar = useCriarViagem();
  const navigate = useNavigate();
  return (
    <Pagina>
      <Voltar to={passe ? "/pagamento" : "/viagens"} rotulo={passe ? "Planos e pagamento" : "Suas viagens"} />
      <h1 className="font-display mb-3 text-4xl leading-tight">Nova viagem</h1>
      <p className="mb-8 text-lg text-texto-2">O básico para chamar a galera. Acomodação e locomoção vocês definem depois, juntos.</p>
      {passe ? (
        <p className="mb-8 flex items-start gap-3 rounded-3xl bg-piscina-claro p-5 text-tinta-piscina">
          <Sparkles aria-hidden className="mt-0.5 size-5 shrink-0" />
          Depois de criar, é só pagar o {passe === "galera" ? "Passe Galera" : "Passe Viagem"} para liberar a viagem. O convite abre assim que ele for pago.
        </p>
      ) : null}
      <FormularioViagem
        tituloBotao={passe ? "Criar e ir para o pagamento" : "Criar viagem"}
        enviando={criar.isPending}
        erro={criar.isError ? <ErroOuPlano erro={criar.error} /> : null}
        aoEnviar={(dados) =>
          criar.mutate(passe ? { ...dados, paraPasse: true } : dados, {
            onSuccess: (v) =>
              void (passe
                ? navigate({ to: "/viagens/$id/plano", params: { id: v.id }, search: { passe }, replace: true })
                : navigate({ to: "/viagens/$id/convidar", params: { id: v.id }, search: { nova: true }, replace: true })),
          })
        }
      />
    </Pagina>
  );
}
