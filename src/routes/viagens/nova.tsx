import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Avatar, Campo } from "@/components/ui/app";
import { Marcar } from "@/features/viagens/escolha";
import { ErroOuPlano } from "@/features/viagens/planos";
import { Pagina } from "@/components/layout";
import { AreaLogada } from "@/features/conta/area-logada";
import { FormularioViagem } from "@/features/viagens/formulario";
import { Voltar } from "@/features/viagens/voltar";
import { useCriarViagem, useParceiros } from "@/lib/consultas";
import { filtrarParceiros } from "@/lib/parceiros";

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
  const [parceiros, setParceiros] = useState<string[]>([]);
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
        depois={<EscolherParceiros valor={parceiros} aoMudar={setParceiros} />}
        aoEnviar={(dados) =>
          criar.mutate({ ...dados, ...(passe ? { paraPasse: true } : {}), ...(parceiros.length ? { parceiros } : {}) }, {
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

/** Os parceiros de viagem (2.1): quem for escolhido já entra na viagem e recebe um aviso. Igual ao app. */
function EscolherParceiros({ valor, aoMudar }: { valor: string[]; aoMudar: (v: string[]) => void }) {
  const lista = useParceiros().data ?? [];
  const [busca, setBusca] = useState("");
  if (!lista.length) return null;
  const visiveis = filtrarParceiros(lista, busca);
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 font-bold text-grafite">Quem vai? (opcional)</legend>
      <p className="text-sm text-texto-3">Seus parceiros de viagem já entram e recebem um aviso. Os outros vão pelo convite.</p>
      {lista.length > 8 ? <Campo rotulo="Buscar parceiro" placeholder="Nome" value={busca} onChange={(e) => setBusca(e.target.value)} /> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        {visiveis.map((p) => (
          <div key={p.id} className="flex items-center gap-3">
            <Avatar nome={p.nome} foto={p.foto} tamanho={32} />
            <Marcar
              rotulo={p.fantasma ? `${p.nome} (sem conta)` : p.nome}
              valor={valor.includes(p.id)}
              aoMudar={(marcado) => aoMudar(marcado ? [...valor, p.id] : valor.filter((x) => x !== p.id))}
            />
          </div>
        ))}
      </div>
      {valor.length ? <p className="text-sm text-texto-3">{valor.length === 1 ? "1 parceiro escolhido" : `${valor.length} parceiros escolhidos`}</p> : null}
    </fieldset>
  );
}
