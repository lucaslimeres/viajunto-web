import { createFileRoute, Link } from "@tanstack/react-router";
import { Sticker } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { CartaoFigurinha } from "@/features/viagens/figurinhas";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { usePremiacao } from "@/lib/consultas";
import { albumVazio, legendaDaFigurinha, numeroDaFigurinha, topoDoAlbum } from "@/lib/figurinhas";

/** O álbum da galera (1.9): as figurinhas de quem levou as votações e os desafios. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/premiacao")({
  component: () => (
    <AreaLogada>
      <TelaPremiacao />
    </AreaLogada>
  ),
});

function TelaPremiacao() {
  const { id } = Route.useParams();
  const premiacao = usePremiacao(id);
  const p = premiacao.data;
  const voltar = <Voltar to="/viagens/$id/desafios" params={{ id }} rotulo="Desafios" />;

  if (premiacao.isError && !p)
    return (
      <Pagina>
        {voltar}
        <Aviso>{mensagemErro(premiacao.error)}</Aviso>
      </Pagina>
    );
  if (!p) return <Carregando />;

  return (
    <Pagina>
      {voltar}
      <section className="flex flex-col gap-6 rounded-[32px] bg-noite p-6 text-areia sm:p-8">
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-bold tracking-wide text-sol">{topoDoAlbum(p)}</span>
          <h1 className="font-display text-4xl">O álbum da galera</h1>
          {p.figurinhas.length ? <p className="text-lavanda">Clique numa figurinha para ver e compartilhar.</p> : null}
        </div>
        {p.figurinhas.length ? (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {p.figurinhas.map((f) => (
              <li key={`${f.desafioId}-${f.vencedorId}`}>
                <Link
                  to="/viagens/$id/figurinha"
                  params={{ id }}
                  search={{ desafioId: f.desafioId, vencedor: f.vencedorId }}
                  aria-label={`Figurinha ${numeroDaFigurinha(f.numero)}: ${f.titulo}, ${legendaDaFigurinha(f)}`}
                  className="block rounded-[22px] transition-opacity hover:opacity-90"
                >
                  <CartaoFigurinha figurinha={f} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-sol text-grafite">
              <Sticker aria-hidden className="size-7" />
            </span>
            <p className="font-bold">O álbum ainda está vazio</p>
            <p className="text-[15px] text-lavanda">{albumVazio(p.faltam)}</p>
            <Button asChild className="mt-2">
              <Link to="/viagens/$id/desafios" params={{ id }}>
                Ver os desafios
              </Link>
            </Button>
          </div>
        )}
      </section>
    </Pagina>
  );
}
