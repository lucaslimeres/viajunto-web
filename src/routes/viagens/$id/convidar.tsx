import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Copy, RefreshCw, Share2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Simbolo } from "@/components/logo";
import { Aviso, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { EsperandoPasse } from "@/features/viagens/planos";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useRenovarConvite, useViagem } from "@/lib/consultas";
import { formatarCodigo, mensagemConvite } from "@/lib/convite";

export const Route = createFileRoute("/viagens/$id/convidar")({
  // `nova`: acabou de criar a viagem (mesmo texto de "Viagem criada!" do app).
  validateSearch: z.object({ nova: z.boolean().optional() }),
  component: () => (
    <AreaLogada>
      <Convidar />
    </AreaLogada>
  ),
});

function Convidar() {
  const { id } = Route.useParams();
  const { nova } = Route.useSearch();
  const viagem = useViagem(id);
  const renovar = useRenovarConvite(id);
  const [copiado, setCopiado] = useState(false);

  if (viagem.isError)
    return (
      <Pagina>
        <Aviso>{mensagemErro(viagem.error)}</Aviso>
      </Pagina>
    );
  if (!viagem.data) return <Carregando />;
  const v = viagem.data;
  const mensagem = mensagemConvite(v.nome, v.convite.link, v.convite.codigo);
  const podeCompartilhar = typeof navigator !== "undefined" && !!navigator.share;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(v.convite.link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // Sem acesso à área de transferência: o link continua na tela para copiar na mão.
    }
  }

  return (
    <Pagina>
      {nova ? <Simbolo className="mb-6 h-14" /> : <Voltar to="/viagens/$id" params={{ id }} rotulo={v.nome} />}
      <h1 className="font-display mb-3 text-4xl leading-tight">{nova ? "Viagem criada!" : "Chame a galera"}</h1>
      <p className="mb-8 text-lg text-texto-2">
        {nova ? "Agora falta o mais importante: chamar a galera. " : ""}Mande o link no grupo do WhatsApp. Quem abrir entra pelo app ou aqui pelo site.
      </p>

      {v.esperandoPasse ? (
        <Link to="/viagens/$id/plano" params={{ id }} className="mb-6 block hover:opacity-90">
          <EsperandoPasse />
        </Link>
      ) : null}

      <div className="mb-6 rounded-3xl border border-borda bg-white p-6 text-center">
        <p className="rotulo mb-2 text-texto-3">Código do convite</p>
        <p className="mb-2 text-4xl font-bold tracking-[0.12em] sm:text-5xl">{formatarCodigo(v.convite.codigo)}</p>
        <p className="break-all text-texto-2">{v.convite.link.replace(/^https:\/\//, "")}</p>
      </div>

      {renovar.isError ? <Aviso>{mensagemErro(renovar.error)}</Aviso> : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        {podeCompartilhar ? (
          <Button tamanho="grande" onClick={() => void navigator.share({ text: mensagem }).catch(() => null)}>
            <Share2 aria-hidden /> Compartilhar convite
          </Button>
        ) : (
          <Button asChild tamanho="grande">
            <a href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`} target="_blank" rel="noreferrer">
              <Share2 aria-hidden /> Mandar no WhatsApp
            </a>
          </Button>
        )}
        <Button variant="contorno" tamanho="grande" onClick={() => void copiar()}>
          {copiado ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copiado ? "Link copiado!" : "Copiar link"}
        </Button>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        {v.papel === "organizador" ? (
          <Confirmar
            titulo="Gerar um link novo?"
            texto="O link e o código atuais param de funcionar. Quem já entrou continua na viagem."
            confirmar="Gerar novo"
            aoConfirmar={() => renovar.mutate()}
            gatilho={
              <Button variant="texto" disabled={renovar.isPending}>
                <RefreshCw aria-hidden /> Gerar link novo
              </Button>
            }
          />
        ) : (
          <span />
        )}
        {nova ? (
          <Button asChild variant="texto">
            <Link to="/viagens/$id" params={{ id }} replace>
              Ir para a viagem
            </Link>
          </Button>
        ) : null}
      </div>
    </Pagina>
  );
}
