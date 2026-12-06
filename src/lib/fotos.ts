// Igual ao viajunto-mobile (src/lib/fotos.ts). Mudou lá, mude aqui.
// Regras de tela da galeria e das provas com foto (1.7).
// Quem venceu o desafio e a ordem das provas vêm prontos da API.
import type { Foto } from "./tipos";

/** Lado maior, em pixels, da foto e da miniatura enviadas (JPEG). */
export const TAMANHOS = { foto: 2048, miniatura: 480 } as const;
export const QUALIDADE = { foto: 0.82, miniatura: 0.7 } as const;
export const LEGENDA_MAX = 140;
/** Quantas fotos dá para escolher de uma vez. */
export const POR_VEZ = 30;

const SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"] as const;
const p2 = (n: number) => String(n).padStart(2, "0");

/** "412 fotos de 17 pessoas". */
export function resumoGaleria(total: number, pessoas: number): string {
  if (!total) return "Nenhuma foto ainda";
  return `${total} ${total === 1 ? "foto" : "fotos"} de ${pessoas} ${pessoas === 1 ? "pessoa" : "pessoas"}`;
}

/** O dia da foto no fuso do celular: "2027-02-07". */
export const diaDaFoto = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
};

/** "06:05", no fuso do celular. */
export const horaDaFoto = (iso: string) => {
  const d = new Date(iso);
  return `${p2(d.getHours())}:${p2(d.getMinutes())}`;
};

export type Filtro = { valor: string; titulo: string };

/**
 * Os filtros da galeria: Todas, um por dia que tem foto (do mais antigo ao mais novo) e
 * Favoritas (as que você curtiu). Dia da semana repetido (viagem com mais de uma semana)
 * ganha a data: "Sáb 7/2".
 */
export function filtrosDaGaleria(fotos: Pick<Foto, "tiradaEm">[]): Filtro[] {
  const dias = [...new Set(fotos.map((f) => diaDaFoto(f.tiradaEm)))].sort();
  const semana = (dia: string) => new Date(`${dia}T12:00:00`).getDay();
  const repetido = (dia: string) => dias.filter((d) => semana(d) === semana(dia)).length > 1;
  return [
    { valor: "todas", titulo: "Todas" },
    ...dias.map((dia) => {
      const d = new Date(`${dia}T12:00:00`);
      return { valor: dia, titulo: repetido(dia) ? `${SEMANA[d.getDay()]!.slice(0, 3)} ${d.getDate()}/${d.getMonth() + 1}` : SEMANA[d.getDay()]! };
    }),
    { valor: "favoritas", titulo: "Favoritas" },
  ];
}

export function filtrar<T extends Pick<Foto, "tiradaEm" | "curti">>(fotos: T[], filtro: string): T[] {
  if (filtro === "todas") return fotos;
  if (filtro === "favoritas") return fotos.filter((f) => f.curti);
  return fotos.filter((f) => diaDaFoto(f.tiradaEm) === filtro);
}

/** "Sábado, 7 de fev, 06:05" ou, sem o horário na foto, "Enviada sábado, 7 de fev, 06:05". */
export function quandoFoi(f: Pick<Foto, "tiradaEm" | "semHorario">): string {
  const d = new Date(f.tiradaEm);
  const texto = `${SEMANA[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}, ${horaDaFoto(f.tiradaEm)}`;
  return f.semHorario ? `Enviada ${texto.charAt(0).toLowerCase()}${texto.slice(1)}` : texto;
}

/**
 * O horário em que a foto foi tirada, do EXIF ("2027:02:07 06:05:12", com o fuso
 * "-03:00" quando a câmera grava). Sem fuso, vale o do celular. Inválido: nulo.
 */
export function dataDoExif(valor: unknown, fuso?: unknown): string | null {
  if (typeof valor !== "string") return null;
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(valor.trim());
  if (!m) return null;
  const [, a, me, d, h, mi, se] = m.map(Number) as number[];
  if (!a || a < 2000 || !me || me > 12 || !d || d > 31 || h! > 23 || mi! > 59 || se! > 59) return null;
  const data =
    typeof fuso === "string" && /^[+-]\d{2}:\d{2}$/.test(fuso.trim())
      ? new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${fuso.trim()}`)
      : new Date(a, me - 1, d, h, mi, se);
  return Number.isNaN(data.getTime()) ? null : data.toISOString();
}

/** As medidas para caber em `maximo` no lado maior, sem aumentar. */
export function medidas(largura: number, altura: number, maximo: number) {
  const escala = Math.min(1, maximo / Math.max(largura, altura));
  return { largura: Math.max(1, Math.round(largura * escala)), altura: Math.max(1, Math.round(altura * escala)) };
}

/** Texto alternativo da foto, para quem usa leitor de tela. */
export const textoDaFoto = (f: Pick<Foto, "legenda" | "autor">) => (f.legenda ? `Foto de ${f.autor.nome}: ${f.legenda}` : `Foto de ${f.autor.nome}`);

/** "1º", "2º". */
export const posicao = (n: number) => `${n}º`;

/** "Provas: 3 de 20". */
export const provasEnviadas = (d: { votaram: number; membros: number }) => `${d.votaram} de ${d.membros}`;
