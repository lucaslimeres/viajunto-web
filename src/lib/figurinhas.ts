// Igual ao viajunto-mobile (src/lib/figurinhas.ts). Mudou lá, mude aqui.
// Regras de tela do álbum de figurinhas (1.9).
// Quem levou e a ordem das figurinhas vêm prontos da API (GET /viagens/:id/premiacao).
import { votos } from "./desafios";
import { horaDaFoto } from "./fotos";
import type { Figurinha, Premiacao } from "./tipos";

/** As cores das figurinhas, em rodízio pelo número. Iguais às do card da API (src/lib/card.ts). */
export const CORES_FIGURINHA = [
  { fundo: "#FF6B4A", tinta: "#2B1A14" },
  { fundo: "#1FB5B0", tinta: "#08302E" },
  { fundo: "#FFC93C", tinta: "#2B2B2B" },
  { fundo: "#FF8A6E", tinta: "#2B1A14" },
  { fundo: "#D6F3F1", tinta: "#08302E" },
  { fundo: "#FFF0C2", tinta: "#2B2B2B" },
] as const;

export const corDaFigurinha = (numero: number) => CORES_FIGURINHA[(Math.max(1, numero) - 1) % CORES_FIGURINHA.length]!;

/** "#01" */
export const numeroDaFigurinha = (numero: number) => `#${String(numero).padStart(2, "0")}`;

/** As duas primeiras letras do nome, como no card: "Ana" → "AN". */
export const iniciaisDaFigurinha = (nome: string) => nome.trim().slice(0, 2).toUpperCase() || "?";

/** "Ana · 9 votos" ou "Caio · foto às 06:12". */
export function legendaDaFigurinha(f: Pick<Figurinha, "vencedor" | "votos" | "foto">): string {
  const nome = f.vencedor.pessoa?.voce ? `${f.vencedor.texto} (você)` : f.vencedor.texto;
  if (f.votos !== null) return `${nome} · ${votos(f.votos)}`;
  return f.foto ? `${nome} · foto às ${horaDaFoto(f.foto.tiradaEm)}` : nome;
}

/** "CARNAVAL 2027 · 6 FIGURINHAS · FALTAM 2" */
export function topoDoAlbum(p: Pick<Premiacao, "viagem" | "figurinhas" | "faltam">): string {
  const n = p.figurinhas.length;
  const partes = [p.viagem.nome, `${n} ${n === 1 ? "figurinha" : "figurinhas"}`];
  if (p.faltam) partes.push(`${p.faltam === 1 ? "falta" : "faltam"} ${p.faltam}`);
  return partes.join(" · ").toUpperCase();
}

/** O que aparece quando o álbum está vazio. */
export const albumVazio = (faltam: number) =>
  faltam
    ? `Tem ${faltam} ${faltam === 1 ? "resultado" : "resultados"} para sair. Revela junto com a galera e a figurinha cai aqui!`
    : "Crie uma votação ou um desafio que vale figurinha. Quem levar ganha a sua aqui.";

/** A mensagem que vai junto com o card. */
export const textoDaFigurinha = (f: Pick<Figurinha, "titulo" | "vencedor">, viagem: string) =>
  `${f.vencedor.texto} levou "${f.titulo}" em ${viagem} e ganhou a figurinha! Feito com o Viajunto.`;

/** A figurinha de quem levou um desafio, para o botão "Ver figurinha". */
export const acharFigurinha = (figurinhas: Figurinha[], desafioId: string, vencedorId?: string | null) =>
  figurinhas.find((f) => f.desafioId === desafioId && (!vencedorId || f.vencedorId === vencedorId)) ?? null;
