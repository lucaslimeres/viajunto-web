import { Link } from "@tanstack/react-router";
import { Heart, LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { horaDaFoto, posicao, textoDaFoto } from "@/lib/fotos";
import type { Foto, Prova } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { textoAndamento, type Andamento } from "./envio-fotos";

/** Peças da galeria e das provas com foto (1.7). Igual ao app. */

/** Quadradinho da grade, que abre a foto. */
export function Miniatura({
  viagemId,
  foto,
  aoAbrir,
}: {
  viagemId: string;
  foto: Foto;
  /** Abre no pop-up (decisão 45); sem ele, vai para a tela da foto. */
  aoAbrir?: () => void;
}) {
  if (aoAbrir)
    return (
      <button
        type="button"
        onClick={aoAbrir}
        aria-label={`Abrir a foto de ${foto.autor.nome}`}
        className="block aspect-square w-full overflow-hidden rounded-2xl bg-borda hover:opacity-90"
      >
        <img src={foto.url} alt={textoDaFoto(foto)} loading="lazy" className="size-full object-cover" />
      </button>
    );
  return (
    <Link
      to="/viagens/$id/foto"
      params={{ id: viagemId }}
      search={{ fotoId: foto.id }}
      aria-label={`Abrir a foto de ${foto.autor.nome}`}
      className="block aspect-square overflow-hidden rounded-2xl bg-borda hover:opacity-90"
    >
      <img
        src={foto.url}
        alt={textoDaFoto(foto)}
        loading="lazy"
        className="size-full object-cover"
      />
    </Link>
  );
}

/** Coração com o número de curtidas. */
export function Curtir({
  foto,
  ocupado,
  aoCurtir,
  deitado = false,
}: {
  foto: Foto;
  ocupado: boolean;
  aoCurtir: () => void;
  deitado?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={foto.curti ? "Descurtir" : "Curtir"}
      aria-pressed={foto.curti}
      disabled={ocupado}
      onClick={aoCurtir}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1 rounded-[18px] border-[1.5px] border-borda bg-white font-bold hover:border-borda-forte disabled:opacity-60",
        deitado
          ? "min-h-11 gap-2 rounded-full px-4"
          : "min-h-16 min-w-14 flex-col px-2.5",
      )}
    >
      <Heart
        aria-hidden
        className={cn("size-[22px] text-link", foto.curti && "fill-link")}
        strokeWidth={2.2}
      />
      {foto.curtidas}
    </button>
  );
}

/** Uma prova: miniatura com o horário, posição, nome, legenda e curtidas. */
export function CartaoProva({
  viagemId,
  prova: p,
  aoCurtir,
  curtindo,
}: {
  viagemId: string;
  prova: Prova;
  aoCurtir: () => void;
  curtindo: boolean;
}) {
  const f = p.foto;
  return (
    <li
      className={cn(
        "flex items-center gap-3.5 rounded-[22px] bg-white p-3",
        p.naFrente
          ? "border-[2.5px] border-sol"
          : "border-[1.5px] border-borda",
      )}
    >
      <Link
        to="/viagens/$id/foto"
        params={{ id: viagemId }}
        search={{ fotoId: f.id }}
        aria-label={`Abrir a prova de ${f.autor.nome}`}
        className="relative block size-[76px] shrink-0 overflow-hidden rounded-2xl bg-borda"
      >
        <img
          src={f.url}
          alt={textoDaFoto(f)}
          loading="lazy"
          className="size-full object-cover"
        />
        <span className="absolute bottom-1 left-1 rounded-full bg-noite px-2 py-0.5 text-[13px] font-bold text-areia">
          {horaDaFoto(f.tiradaEm)}
        </span>
      </Link>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5">
          <span className="text-[17px] font-bold text-texto-3">
            {posicao(p.posicao)}
          </span>
          <span className="min-w-0 [overflow-wrap:anywhere] text-lg font-bold">
            {f.autor.voce ? `${f.autor.nome} (você)` : f.autor.nome}
          </span>
          {p.naFrente ? <Selo tom="sol-forte">NA FRENTE</Selo> : null}
        </p>
        {f.legenda ? (
          <p className="line-clamp-2 text-[15px] text-texto-2">{f.legenda}</p>
        ) : null}
        {f.semHorario ? (
          <p className="text-[13px] text-texto-3">
            Sem horário na foto: vale o do envio
          </p>
        ) : null}
      </div>
      <Curtir foto={f} ocupado={curtindo} aoCurtir={aoCurtir} />
    </li>
  );
}

/** Faixa do envio das fotos: "Enviando 3 de 12 fotos…". */
export function AvisoEnvio({
  andamento: a,
  aoFechar,
}: {
  andamento: Andamento;
  aoFechar: () => void;
}) {
  const erro = !a.enviando && a.falhas > 0;
  return (
    <div
      role="status"
      className={cn(
        "flex min-h-13 items-center gap-3 rounded-[18px] px-4",
        erro
          ? "bg-coral-claro text-[#7A2412]"
          : "bg-piscina-claro text-tinta-piscina",
      )}
    >
      {a.enviando ? (
        <LoaderCircle aria-hidden className="size-5 animate-spin" />
      ) : null}
      <span className="flex-1 font-semibold">{textoAndamento(a)}</span>
      {!a.enviando ? (
        <button
          type="button"
          onClick={aoFechar}
          className="min-h-11 px-2 font-bold"
        >
          OK
        </button>
      ) : null}
    </div>
  );
}

/** Botão que abre a escolha de arquivos (fotos do computador ou, no celular, câmera e galeria). */
export function EscolherFotos({
  children,
  varias = true,
  aoEscolher,
  variant,
  tamanho,
  className,
}: {
  children: ReactNode;
  varias?: boolean;
  aoEscolher: (arquivos: File[]) => void;
  variant?: "primario" | "grafite";
  tamanho?: "padrao" | "grande";
  className?: string;
}) {
  return (
    <Button
      asChild
      variant={variant}
      tamanho={tamanho}
      className={cn(
        "cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-grafite has-[:focus-visible]:ring-offset-2",
        className,
      )}
    >
      <label>
        {children}
        <input
          type="file"
          accept="image/*"
          multiple={varias}
          className="sr-only"
          onChange={(e) => {
            aoEscolher([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </label>
    </Button>
  );
}
