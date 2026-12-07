// Igual ao viajunto-mobile (src/lib/configuracao.ts). Mudou lá, mude aqui.
// Regras de tela de destinos, acomodação e locomoção (2.1). As contas (parte de cada um) são da API.
import { z } from "zod";
import type { MeioComTrecho, MeioLocomocao, Pendencias, TipoAcomodacao } from "./tipos";

export const LIMITE_DESTINOS = 10;
export const MAX_PARCELAS = 24;

export const TIPOS_ACOMODACAO: readonly { valor: TipoAcomodacao; titulo: string }[] = [
  { valor: "hotel", titulo: "Hotel" },
  { valor: "pousada", titulo: "Pousada" },
  { valor: "hostel", titulo: "Hostel" },
  { valor: "casa_alugada", titulo: "Casa alugada" },
  { valor: "casa_conhecido", titulo: "Casa de parente ou amigo" },
];
export const nomeDoTipo = (t: TipoAcomodacao) => TIPOS_ACOMODACAO.find((x) => x.valor === t)!.titulo;
/** Cada um marca a própria reserva. */
export const temReserva = (t: TipoAcomodacao) => t === "hotel" || t === "pousada" || t === "hostel";
/** Tem o link do lugar ou da reserva (Airbnb, Booking). */
export const temLink = (t: TipoAcomodacao) => t !== "casa_conhecido";

export const MEIOS: readonly { valor: MeioLocomocao; titulo: string }[] = [
  { valor: "onibus", titulo: "Ônibus" },
  { valor: "trem", titulo: "Trem" },
  { valor: "metro", titulo: "Metrô" },
  { valor: "aviao", titulo: "Avião" },
  { valor: "carro", titulo: "Carro" },
];
export const nomeDoMeio = (m: MeioLocomocao) => MEIOS.find((x) => x.valor === m)!.titulo;
export const temTrecho = (m: MeioLocomocao): m is MeioComTrecho => m !== "carro";

/** Quantas coisas faltam configurar, e o texto do cartão da viagem. */
export function faltando(p: Pendencias | undefined): string[] {
  if (!p) return [];
  return [p.destinos ? "destinos" : null, p.acomodacao ? "acomodação" : null, p.locomocao ? "locomoção" : null].filter((x): x is string => !!x);
}

/** Lista em português: "a, b e c". */
export function emLista(itens: string[]) {
  return itens.length <= 1 ? (itens[0] ?? "") : `${itens.slice(0, -1).join(", ")} e ${itens.at(-1)}`;
}

/** Cada busca no campo inteligente é uma sessão do Google (cobra por sessão, não por letra). */
export const novaSessao = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const link = z
  .string()
  .trim()
  .max(500, { error: "Use um link de até 500 letras." })
  .refine((t) => !t || /^https?:\/\/[^\s]+\.[^\s]+$/i.test(t), { error: "Cole um link que comece com https://." });

/** Mesmas regras da API. */
export const esquemaAcomodacao = z.object({
  nome: z.string().trim().min(1, { error: "Dê um nome para o lugar." }).max(80, { error: "Use até 80 letras no nome." }),
  complemento: z.string().trim().max(80, { error: "Use até 80 letras no complemento." }),
  link,
});

const hora = /^([01]\d|2[0-3]):[0-5]\d$/;
export const esquemaTrecho = z
  .object({
    descricao: z.string().trim().max(80, { error: "Use até 80 letras na descrição." }),
    saidaData: z.string().min(1, { error: "Informe o dia da saída." }),
    saidaHora: z.string().regex(hora, { error: "Informe o horário da saída." }),
    chegadaData: z.string(),
    chegadaHora: z.string().refine((t) => !t || hora.test(t), { error: "Use o horário no formato 08:30." }),
    link,
  })
  .refine((t) => !t.chegadaData === !t.chegadaHora, { error: "Na chegada, informe o dia e o horário (ou deixe os dois em branco).", path: ["chegadaHora"] })
  .refine((t) => !t.chegadaData || !t.chegadaHora || `${t.chegadaData} ${t.chegadaHora}` >= `${t.saidaData} ${t.saidaHora}`, {
    error: "A chegada precisa ser depois da saída.",
    path: ["chegadaHora"],
  });
