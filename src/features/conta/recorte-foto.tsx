import { Minus, Plus } from "lucide-react";
import { AlertDialog } from "radix-ui";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { centro, escalaNoQuadro, mudarZoom, prender, recorteDaFoto, type Posicao, type Recorte, ZOOM_MAXIMO } from "@/lib/recorte";

/** Lado do quadro do recorte, em pixels da tela. */
const QUADRO = 280;
const PASSO_TECLADO = 12;

type Medidas = { largura: number; altura: number; url: string };

/**
 * O recorte da foto de perfil (decisão 45): a pessoa arrasta a foto para ajustar a posição e usa o zoom,
 * antes de enviar. O círculo mostra como o avatar vai ficar. Pelo teclado, as setas movem e + e - aproximam.
 */
export function RecorteFoto({ arquivo, aoCancelar, aoConfirmar }: { arquivo: File | null; aoCancelar: () => void; aoConfirmar: (r: Recorte) => void }) {
  const [medidas, setMedidas] = useState<Medidas | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState<Posicao>({ x: 0, y: 0 });
  const arrasto = useRef<{ x: number; y: number; inicio: Posicao } | null>(null);

  useEffect(() => {
    if (!arquivo) return;
    let vivo = true;
    const url = URL.createObjectURL(arquivo);
    // O tamanho com a rotação do EXIF já aplicada, igual ao que o <img> mostra.
    createImageBitmap(arquivo, { imageOrientation: "from-image" })
      .then((b) => {
        if (!vivo) return b.close();
        const m = { largura: b.width, altura: b.height, url };
        b.close();
        setMedidas(m);
        setZoom(1);
        setErro(null);
        setPos(centro(m.largura, m.altura, QUADRO, escalaNoQuadro(m.largura, m.altura, QUADRO, 1)));
      })
      .catch(() => vivo && setErro("Esse arquivo não é uma foto que o navegador abre. Use JPG ou PNG."));
    return () => {
      vivo = false;
      setMedidas(null);
      URL.revokeObjectURL(url);
    };
  }, [arquivo]);

  const escala = medidas ? escalaNoQuadro(medidas.largura, medidas.altura, QUADRO, zoom) : 1;
  const mover = (p: Posicao) => medidas && setPos(prender(p, medidas.largura, medidas.altura, QUADRO, escala));
  function trocarZoom(novo: number) {
    if (!medidas) return;
    const z = Math.min(ZOOM_MAXIMO, Math.max(1, novo));
    setPos((p) => mudarZoom(p, medidas.largura, medidas.altura, QUADRO, escala, escalaNoQuadro(medidas.largura, medidas.altura, QUADRO, z)));
    setZoom(z);
  }

  function aoApertar(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    arrasto.current = { x: e.clientX, y: e.clientY, inicio: pos };
  }
  function aoArrastar(e: PointerEvent<HTMLDivElement>) {
    const a = arrasto.current;
    if (a) mover({ x: a.inicio.x + e.clientX - a.x, y: a.inicio.y + e.clientY - a.y });
  }
  function aoTeclar(e: KeyboardEvent<HTMLDivElement>) {
    const passos: Record<string, Posicao> = { ArrowLeft: { x: PASSO_TECLADO, y: 0 }, ArrowRight: { x: -PASSO_TECLADO, y: 0 }, ArrowUp: { x: 0, y: PASSO_TECLADO }, ArrowDown: { x: 0, y: -PASSO_TECLADO } };
    const passo = passos[e.key];
    if (passo) {
      e.preventDefault();
      mover({ x: pos.x + passo.x, y: pos.y + passo.y });
    } else if (e.key === "+" || e.key === "=") trocarZoom(zoom + 0.2);
    else if (e.key === "-") trocarZoom(zoom - 0.2);
  }

  return (
    <AlertDialog.Root open={!!arquivo} onOpenChange={(aberto) => !aberto && aoCancelar()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-noite/60" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-areia p-6 shadow-xl">
          <AlertDialog.Title className="font-display mb-1 text-2xl leading-tight">Ajuste a sua foto</AlertDialog.Title>
          <AlertDialog.Description className="mb-4 text-texto-2">Arraste para escolher a parte que aparece. O zoom aproxima.</AlertDialog.Description>
          {erro ? (
            <p role="alert" className="mb-4 text-link">{erro}</p>
          ) : (
            <>
              <div
                role="application"
                tabIndex={0}
                aria-label="Posição da foto. Use as setas para mover, e + ou - para o zoom."
                onPointerDown={aoApertar}
                onPointerMove={aoArrastar}
                onPointerUp={() => (arrasto.current = null)}
                onPointerCancel={() => (arrasto.current = null)}
                onKeyDown={aoTeclar}
                className="relative mx-auto touch-none cursor-grab overflow-hidden rounded-2xl bg-noite outline-none select-none focus-visible:ring-2 focus-visible:ring-grafite focus-visible:ring-offset-2 active:cursor-grabbing"
                style={{ width: QUADRO, height: QUADRO }}
              >
                {medidas ? (
                  <img
                    src={medidas.url}
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left"
                    style={{ width: medidas.largura * escala, height: medidas.altura * escala, transform: `translate(${pos.x}px, ${pos.y}px)` }}
                  />
                ) : null}
                {/* O círculo do avatar; fora dele, escurecido. */}
                <div aria-hidden className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_rgba(28,22,51,0.55)]" />
              </div>
              <div className="mt-4 flex items-center gap-2">
                <button type="button" aria-label="Afastar" onClick={() => trocarZoom(zoom - 0.2)} disabled={zoom <= 1} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-borda disabled:opacity-40">
                  <Minus aria-hidden className="size-5" />
                </button>
                <input
                  type="range"
                  aria-label="Zoom"
                  min={1}
                  max={ZOOM_MAXIMO}
                  step={0.01}
                  value={zoom}
                  onChange={(e) => trocarZoom(Number(e.target.value))}
                  className="h-11 flex-1 accent-coral"
                />
                <button type="button" aria-label="Aproximar" onClick={() => trocarZoom(zoom + 0.2)} disabled={zoom >= ZOOM_MAXIMO} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-borda disabled:opacity-40">
                  <Plus aria-hidden className="size-5" />
                </button>
              </div>
            </>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <Button variant="contorno">Cancelar</Button>
            </AlertDialog.Cancel>
            {!erro ? (
              <Button
                disabled={!medidas}
                onClick={() => medidas && aoConfirmar(recorteDaFoto(pos, medidas.largura, medidas.altura, QUADRO, escala))}
              >
                Usar essa foto
              </Button>
            ) : null}
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
