import { createFileRoute } from "@tanstack/react-router";
import { Download, Share2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { CartaoFigurinha } from "@/features/viagens/figurinhas";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useCard, usePremiacao } from "@/lib/consultas";
import { acharFigurinha, numeroDaFigurinha, textoDaFigurinha } from "@/lib/figurinhas";

/**
 * Uma figurinha (1.9): o card dos stories, como vai sair, e "Compartilhar". No celular, o
 * navegador abre a folha de compartilhar com a imagem; no computador, baixa o PNG.
 */
export const Route = createFileRoute("/viagens/$id/figurinha")({
  validateSearch: z.object({ desafioId: z.string().catch(""), vencedor: z.string().optional().catch(undefined) }),
  component: () => (
    <AreaLogada>
      <TelaFigurinha />
    </AreaLogada>
  ),
});

function TelaFigurinha() {
  const { id } = Route.useParams();
  const { desafioId, vencedor } = Route.useSearch();
  const premiacao = usePremiacao(id);
  const p = premiacao.data;
  const f = p ? acharFigurinha(p.figurinhas, desafioId, vencedor) : null;
  const card = useCard(f?.card ?? null);
  const imagem = useMemo(() => (card.data ? URL.createObjectURL(card.data) : null), [card.data]);
  useEffect(() => () => (imagem ? URL.revokeObjectURL(imagem) : undefined), [imagem]);
  const [aviso, setAviso] = useState<string | null>(null);
  const voltar = <Voltar to="/viagens/$id/premiacao" params={{ id }} rotulo="Álbum" />;

  if (premiacao.isError && !p)
    return (
      <Pagina>
        {voltar}
        <Aviso>{mensagemErro(premiacao.error)}</Aviso>
      </Pagina>
    );
  if (!p) return <Carregando />;
  if (!f)
    return (
      <Pagina>
        {voltar}
        <Aviso>Essa figurinha não está no álbum.</Aviso>
      </Pagina>
    );

  const nome = `figurinha-${f.numero}.png`;
  const arquivo = card.data ? new File([card.data], nome, { type: "image/png" }) : null;
  const podeCompartilhar = !!arquivo && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [arquivo] });

  async function compartilhar() {
    setAviso(null);
    try {
      await navigator.share({ files: [arquivo!], text: textoDaFigurinha(f!, p!.viagem.nome) });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setAviso("Não deu para compartilhar daqui. Baixe a imagem e mande do jeito que preferir.");
    }
  }

  return (
    <Pagina>
      {voltar}
      <section className="flex flex-col gap-6 rounded-[32px] bg-noite p-6 text-areia sm:p-8">
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-bold tracking-wide text-sol">{`${p.viagem.nome} · FIGURINHA ${numeroDaFigurinha(f.numero)}`.toUpperCase()}</span>
          <h1 className="font-display text-4xl">{f.vencedor.pessoa?.voce ? "Você ganhou a figurinha!" : `${f.vencedor.texto} ganhou a figurinha!`}</h1>
        </div>
        <div className="flex justify-center">
          {imagem ? (
            <img src={imagem} alt={`Card da figurinha: ${f.titulo}, ${f.vencedor.texto}`} className="aspect-[9/16] w-full max-w-[320px] rounded-[20px]" />
          ) : card.isError ? (
            <div className="w-full max-w-[260px] py-4">
              <CartaoFigurinha figurinha={f} />
            </div>
          ) : (
            <Carregando texto="Preparando o card" />
          )}
        </div>
        <p className="text-center text-[15px] text-lavanda">Pronto para os stories: manda para a galera ou posta direto.</p>
        <Aviso>{aviso ?? (card.isError ? mensagemErro(card.error) : null)}</Aviso>
        <div className="flex flex-wrap justify-center gap-3">
          {podeCompartilhar ? (
            <Button tamanho="grande" onClick={() => void compartilhar()}>
              <Share2 aria-hidden /> Compartilhar
            </Button>
          ) : null}
          {imagem ? (
            <Button asChild tamanho="grande" variant={podeCompartilhar ? "contorno" : "primario"}>
              <a href={imagem} download={nome}>
                <Download aria-hidden /> Baixar a imagem
              </a>
            </Button>
          ) : null}
        </div>
      </section>
    </Pagina>
  );
}
