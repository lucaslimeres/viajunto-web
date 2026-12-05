// Igual ao viajunto-mobile (src/lib/nota.ts).
import type { GrupoConsumo, Membro } from "./tipos";

/** Para quem vai um item da nota: todo mundo, um grupo de consumo (`grupo:<id>`) ou só eu. */
export type DestinoItem = "todos" | "eu" | `grupo:${string}`;

/** As opções de cada item: Todos (n), os grupos com alguém da viagem e Só eu. */
export function opcoesDeDestino(membros: Pick<Membro, "id">[], grupos: GrupoConsumo[]): { valor: DestinoItem; titulo: string }[] {
  const ids = new Set(membros.map((m) => m.id));
  const comGente = grupos
    .map((g) => ({ g, n: g.membros.filter((u) => ids.has(u)).length }))
    .filter(({ n }) => n > 0)
    .map(({ g, n }) => ({ valor: `grupo:${g.id}` as const, titulo: `${g.nome} (${n})` }));
  return [{ valor: "todos", titulo: `Todos (${membros.length})` }, ...comGente, { valor: "eu", titulo: "Só eu" }];
}

/** Quem divide o item. Grupo apagado volta para todos. */
export function participantesDoDestino(destino: DestinoItem, membros: Pick<Membro, "id" | "voce">[], grupos: GrupoConsumo[]): string[] {
  const todos = membros.map((m) => m.id);
  if (destino === "eu") return membros.filter((m) => m.voce).map((m) => m.id);
  if (destino === "todos") return todos;
  const grupo = grupos.find((g) => `grupo:${g.id}` === destino);
  const dele = grupo ? todos.filter((u) => grupo.membros.includes(u)) : [];
  return dele.length ? dele : todos;
}

/** A chave de acesso em blocos de 4, como no cupom. */
export const formatarChave = (chave: string) => chave.replace(/\D/g, "").replace(/(\d{4})(?=\d)/g, "$1 ");

/** A página da Sefaz que o celular abriu já mostra os itens (e não um captcha ou erro)? */
export const paginaTemItens = (html: string) => /id=["']?tabResult/i.test(html);

/** O texto lido parece o link do QR Code (e não só a chave)? */
export const ehLink = (texto: string) => /^https?:\/\//i.test(texto.trim());

/** "05/12/2026 às 10:22", no horário de Brasília (a nota vem do Brasil, sem horário de verão). */
export function emissao(iso: string): string {
  const d = new Date(new Date(iso).getTime() - 3 * 60 * 60 * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} às ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

/** "1,254 KG" ou "12 UN". */
export const quantidadeItem = (quantidade: number, unidade: string) => `${String(quantidade).replace(".", ",")} ${unidade}`.trim();
