// Igual ao viajunto-mobile (src/lib/parceiros.ts). Parceiros de viagem (2.1): os textos da lista. Quem entra na lista vem da API.
import type { Parceiro } from "./tipos";

/** "3 viagens juntos", "Acrescentado por você" ou o e-mail de quem ainda não tem conta. */
export function textoParceiro(p: Pick<Parceiro, "viagensJuntos" | "fantasma" | "email">): string {
  const viagens = p.viagensJuntos === 0 ? "Acrescentado por você" : p.viagensJuntos === 1 ? "1 viagem juntos" : `${p.viagensJuntos} viagens juntos`;
  return p.fantasma && p.email ? `${viagens} · ${p.email}` : viagens;
}

/** Busca por nome (sem acento e sem diferença de maiúscula). */
export function filtrarParceiros<T extends { nome: string }>(lista: T[], busca: string): T[] {
  const tirar = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
  const b = tirar(busca);
  return b ? lista.filter((p) => tirar(p.nome).includes(b)) : lista;
}
