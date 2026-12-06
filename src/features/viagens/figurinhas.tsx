import { corDaFigurinha, iniciaisDaFigurinha, legendaDaFigurinha, numeroDaFigurinha } from "@/lib/figurinhas";
import type { Figurinha } from "@/lib/tipos";

/** A figurinha do álbum (1.9): número, quem levou (foto ou iniciais), o título e "Ana · 9 votos". Igual ao app. */
export function CartaoFigurinha({ figurinha: f }: { figurinha: Figurinha }) {
  const cor = corDaFigurinha(f.numero);
  return (
    <div
      className="flex flex-col items-center gap-2 rounded-[22px] border-[6px] border-areia p-3 pb-4 text-center"
      style={{ backgroundColor: cor.fundo, color: cor.tinta, transform: `rotate(${f.numero % 2 ? -2 : 2}deg)` }}
    >
      <span className="self-start text-sm font-bold">{numeroDaFigurinha(f.numero)}</span>
      <span className="flex size-24 items-center justify-center overflow-hidden rounded-full border-[3px] border-grafite bg-areia sm:size-28">
        {f.foto ? (
          <img src={f.foto.url} alt={`Foto de ${f.vencedor.texto}`} className="size-full object-cover" />
        ) : (
          <span className="font-display text-4xl text-grafite">{iniciaisDaFigurinha(f.vencedor.texto)}</span>
        )}
      </span>
      <span className="font-display line-clamp-2 text-lg leading-tight sm:text-xl">{f.titulo}</span>
      <span className="text-sm">{legendaDaFigurinha(f)}</span>
    </div>
  );
}
