import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState, type ReactNode } from "react";

/** O mínimo que o visualizador precisa de uma foto: a miniatura (mostra enquanto a grande chega) e a grande. */
export type FotoVisivel = { id: string; url: string; urlGrande: string };

/**
 * As fotos num pop-up escuro (decisão 45): os botões e as setas do teclado passam de uma para outra.
 * Serve para a galeria e para as fotos da acomodação. No app, a pessoa arrasta para o lado.
 */
export function VisualizadorFotos<T extends FotoVisivel>({
  fotos,
  inicio,
  aoFechar,
  rotulo,
  rodape,
}: {
  fotos: T[];
  /** Qual foto abrir; nulo deixa o pop-up fechado. */
  inicio: number | null;
  aoFechar: () => void;
  /** O texto alternativo de cada foto. */
  rotulo: (f: T, i: number) => string;
  rodape?: (f: T, i: number) => ReactNode;
}) {
  const [atual, setAtual] = useState(inicio ?? 0);
  const [aberto, setAberto] = useState<number | null>(null);
  // Abriu em outra foto: começa nela.
  if (inicio !== aberto) {
    setAberto(inicio);
    if (inicio !== null) setAtual(inicio);
  }
  const total = fotos.length;
  if (inicio === null || !total) return null;
  const vez = Math.min(atual, total - 1);
  const foto = fotos[vez]!;
  const ir = (passo: number) => setAtual((vez + passo + total) % total);

  return (
    <Dialog.Root open onOpenChange={(aberto) => !aberto && aoFechar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-noite/95" />
        <Dialog.Content
          aria-describedby={undefined}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") ir(1);
            else if (e.key === "ArrowLeft") ir(-1);
          }}
          className="fixed inset-0 z-50 flex flex-col text-areia outline-none"
        >
          <div className="flex min-h-14 items-center justify-between gap-3 px-4 pt-2">
            <Dialog.Title className="text-sm font-semibold text-lavanda">
              {total > 1 ? `Foto ${vez + 1} de ${total}` : "Foto"}
            </Dialog.Title>
            <Dialog.Close
              aria-label="Fechar as fotos"
              className="flex size-11 items-center justify-center rounded-full bg-areia/10 hover:bg-areia/20 focus-visible:ring-2 focus-visible:ring-areia"
            >
              <X aria-hidden className="size-6" />
            </Dialog.Close>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16">
            <img
              key={foto.id}
              src={foto.urlGrande}
              alt={rotulo(foto, vez)}
              className="max-h-full max-w-full rounded-xl object-contain"
              style={{ backgroundImage: `url(${foto.url})`, backgroundSize: "cover" }}
            />
            {total > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="Foto anterior"
                  onClick={() => ir(-1)}
                  className="absolute top-1/2 left-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-areia text-grafite shadow-lg hover:bg-white focus-visible:ring-2 focus-visible:ring-coral sm:left-4 sm:size-12"
                >
                  <ChevronLeft aria-hidden className="size-6" />
                </button>
                <button
                  type="button"
                  aria-label="Próxima foto"
                  onClick={() => ir(1)}
                  className="absolute top-1/2 right-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-areia text-grafite shadow-lg hover:bg-white focus-visible:ring-2 focus-visible:ring-coral sm:right-4 sm:size-12"
                >
                  <ChevronRight aria-hidden className="size-6" />
                </button>
              </>
            ) : null}
          </div>
          {rodape ? <div className="mx-auto flex w-full max-w-2xl flex-col gap-2 px-4 py-3">{rodape(foto, vez)}</div> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
