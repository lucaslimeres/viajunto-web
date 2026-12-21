// Igual ao viajunto-mobile (src/lib/configuracao.ts). Mudou lá, mude aqui.
// Regras de tela de destinos, acomodação e locomoção (2.1). As contas (parte de cada um) são da API.
import { z } from "zod";
import { reais } from "./dinheiro";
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

// --- Fotos da acomodação (decisão 40) ---

/** O máximo de fotos de cada acomodação e o tamanho do título (os mesmos da API). */
export const LIMITE_FOTOS_ACOMODACAO = 30;
export const MAX_TITULO_FOTO = 60;

export const esquemaTituloFoto = z.string().trim().max(MAX_TITULO_FOTO, { error: `O título pode ter até ${MAX_TITULO_FOTO} letras.` });

/** Quantas fotos ainda cabem na acomodação. */
export const cabemFotos = (atuais: number) => Math.max(0, LIMITE_FOTOS_ACOMODACAO - atuais);

/** "Enviar 3 fotos", "Enviando 2 de 3…". */
export function textoEnvioFotos(total: number, feitas: number | null): string {
  if (feitas === null) return total === 1 ? "Enviar 1 foto" : `Enviar ${total} fotos`;
  return `Enviando ${Math.min(feitas + 1, total)} de ${total}…`;
}

/** O nome da foto para quem usa leitor de tela. */
export const textoFotoAcomodacao = (titulo: string | null, i: number) => titulo || `Foto ${i + 1} da hospedagem`;

/** Embaixo do nome no aluguel (decisão 45): "3x de R$ 300,00". As parcelas são da API. */
export function textoParcelas(parcelas: { valor: number }[]): string {
  const valores = parcelas.map((p) => p.valor);
  const menor = Math.min(...valores);
  const maior = Math.max(...valores);
  return menor === maior ? `${valores.length}x de ${reais(menor)}` : `${valores.length} parcelas de ${reais(menor)} a ${reais(maior)}`;
}

// --- Quartos (decisão 45) ---------------------------------------------------------------

export const MAX_NOME_QUARTO = 40;
export const MAX_VAGAS_QUARTO = 20;

/** O hostel não tem quartos; no hotel e na pousada cada um cria o seu; na casa, quem organiza. */
export const temQuartos = (t: TipoAcomodacao) => t !== "hostel";

export const esquemaQuarto = z.object({
  nome: z.string().trim().max(MAX_NOME_QUARTO, { error: `O nome do quarto pode ter até ${MAX_NOME_QUARTO} letras.` }),
  vagas: z
    .string()
    .trim()
    .refine((t) => t === "" || (/^\d+$/.test(t) && Number(t) >= 1 && Number(t) <= MAX_VAGAS_QUARTO), { error: `Use um número de 1 a ${MAX_VAGAS_QUARTO}, ou deixe em branco.` }),
});

/** "2 de 3 pessoas", "2 pessoas". */
export function textoOcupacao(pessoas: number, vagas: number | null): string {
  if (vagas !== null) return `${pessoas} de ${vagas} ${vagas === 1 ? "pessoa" : "pessoas"}`;
  return pessoas === 1 ? "1 pessoa" : `${pessoas} pessoas`;
}

/** O texto de cima da seção de quartos, conforme quem cria. */
export function ajudaQuartos(quemCria: "todos" | "organizador", podeCriar: boolean): string {
  if (quemCria === "todos") return "Cada um cria o seu quarto e junta quem vai dormir junto.";
  return podeCriar ? "Crie os quartos da casa. Cada um escolhe onde vai dormir." : "Escolha o quarto onde você vai dormir.";
}
