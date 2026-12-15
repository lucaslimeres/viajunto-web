import { ApiError } from "./api";
import type { LimitesPlano, PlanoViagem, SituacaoAssinatura } from "./tipos";

// Plans and prices from the discovery (viajunto-contexto, docs/discovery.md → Monetização).
// Static on purpose: when the API exists, prices may come from it.

export interface Plano {
  id: "gratuito" | "passe-viagem" | "passe-galera" | "assinatura";
  rotulo: string;
  nome: string;
  preco: string;
  periodo: string | null;
  nota: string;
  itens: string[];
  /** O mais escolhido aparece em azul piscina (dinheiro), com o selo noite. */
  destaque?: boolean;
}

export const PLANOS: Plano[] = [
  {
    id: "gratuito",
    rotulo: "Para começar",
    nome: "Gratuito",
    preco: "R$ 0",
    periodo: null,
    nota: "Para grupos de até 5 pessoas.",
    itens: ["Despesas ilimitadas", "Acerto via Pix", "3 desafios por viagem", "200 fotos na galeria"],
  },
  {
    id: "passe-viagem",
    rotulo: "Por viagem",
    nome: "Passe Viagem",
    preco: "R$ 29,90",
    periodo: "por viagem",
    nota: "Até 10 pessoas. Cerca de R$ 3 para cada um.",
    itens: ["Divisão por item e por consumo", "Leitura de notas ilimitada", "Desafios ilimitados", "Relatório em PDF e Excel", "5 vídeos em HD sem marca"],
  },
  {
    id: "passe-galera",
    rotulo: "Mais escolhido",
    nome: "Passe Galera",
    preco: "R$ 49,90",
    periodo: "por viagem",
    nota: "Sem limite de pessoas. Cerca de R$ 2,50 para cada um com 20.",
    itens: ["Tudo do Passe Viagem", "3.000 fotos em alta qualidade", "Fotos guardadas por 2 anos", "Relatório em PDF e Excel"],
    destaque: true,
  },
  {
    id: "assinatura",
    rotulo: "Quem viaja muito",
    nome: "Assinatura",
    preco: "R$ 119,90",
    periodo: "por ano",
    nota: "Ou R$ 24,90 por mês. Compensa a partir de 3 viagens no ano.",
    itens: ["Todas as suas viagens premium", "Sem limite de pessoas por viagem", "Fotos guardadas enquanto durar", "Temas exclusivos de premiação"],
  },
];

// --- Regras de tela dos planos (2.0). Igual ao viajunto-mobile (src/lib/planos.ts). Mudou lá, mude aqui. ---
// Preço, limite e plano de cada viagem vêm da API (`GET /planos` e `/viagens/:id/plano`).
/** O erro de quem passou do limite do Gratuito: a tela oferece os planos. */
export const passouDoLimite = (erro: unknown) => erro instanceof ApiError && erro.codigo === "limite_do_plano";

/** Sem a Pagar.me configurada na API: a compra "abre em breve". */
export const compraFechada = (erro: unknown) => erro instanceof ApiError && erro.codigo === "pagamento_indisponivel";

export function mascararCpf(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  return d.replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}

/** Dígitos verificadores do CPF (a API confere de novo). */
export function cpfValido(valor: string): boolean {
  const cpf = valor.replace(/\D/g, "");
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const dv = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(cpf[i]) * (n + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(cpf[9]) && dv(10) === Number(cpf[10]);
}

export function mascararCelular(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export const celularValido = (valor: string) => /^\d{10,11}$/.test(valor.replace(/\D/g, ""));

/** Quantas pessoas cabem (nulo: sem limite). `pessoas` vem da API nova; `membros`, das antigas. */
export const pessoasDoPlano = (p: { membros: number; pessoas?: number | null }) => (p.pessoas === undefined ? p.membros : p.pessoas);

/** "Até 10 pessoas" ou "Sem limite de pessoas". */
export const textoPessoas = (p: { membros: number; pessoas?: number | null }) => {
  const n = pessoasDoPlano(p);
  return n === null ? "Sem limite de pessoas" : `Até ${n} pessoas`;
};

/** As vantagens de um plano, na ordem das telas. */
export function vantagens(l: LimitesPlano): string[] {
  return [
    pessoasDoPlano(l) === null ? "Pessoas sem limite" : `${textoPessoas(l)} na viagem`,
    l.desafios === null ? "Desafios e votações sem limite" : `${l.desafios} desafios e votações`,
    `${l.fotos.toLocaleString("pt-BR")} fotos na galeria`,
    l.notas === null ? "Notas fiscais sem limite" : `${l.notas} notas fiscais`,
    l.porItem ? "Grupos de consumo e nota dividida item a item" : "Nota dividida igual entre as mesmas pessoas",
    l.porItem ? "Relatório dos gastos em PDF e Excel" : "Sem o relatório em PDF e Excel",
    l.marcaDagua ? "Figurinhas com \"feito com Viajunto\"" : "Figurinhas sem marca d'água",
  ];
}

/** "3 de 5", ou "12" quando não tem limite. */
export const uso = (usado: number, limite: number | null) => (limite === null ? `${usado}` : `${usado} de ${limite}`);

/** Como a viagem ficou liberada, para o selo da tela. */
export function origemDoPlano(p: Pick<PlanoViagem, "origem" | "nome">): string {
  if (p.origem === "assinatura") return "Liberada pela Assinatura de quem organiza";
  if (p.origem === "passe") return `${p.nome} liberado`;
  return "Plano Gratuito";
}

const SITUACOES: Record<SituacaoAssinatura, string> = { ativa: "Ativa", atrasada: "Pagamento atrasado", cancelada: "Cancelada" };
export const situacaoDaAssinatura = (s: SituacaoAssinatura) => SITUACOES[s];

/** Enquanto espera o Pix, a tela pergunta à API a cada tantos milissegundos. */
export const CONFERIR_PIX_MS = 5_000;

/** Mensal ou anual: quanto sai por mês, para comparar. */
export const porMes = (valor: number, plano: "mensal" | "anual") => (plano === "anual" ? Math.round(valor / 12) : valor);

/** O que cada plano é, na vitrine de "Planos e pagamento" (igual à landing). */
export const SOBRE_O_PLANO = {
  gratuito: "Para começar. Vale em toda viagem sem Passe.",
  viagem: "Para uma viagem só. Pagamento único, no Pix ou no cartão.",
  galera: "Para uma viagem só, com a galera grande. Pagamento único, no Pix ou no cartão.",
  assinatura: "Para quem viaja muito: vale em todas as viagens que você organizar. Mensal ou anual, no cartão.",
} as const;

/** Viagens que ainda podem ganhar um Passe: as que não acabaram, as mais próximas primeiro. */
export function viagensParaPasse<T extends { dataVolta: string; dataIda: string }>(viagens: T[], hoje: Date = new Date()): T[] {
  const dia = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
  return viagens.filter((v) => v.dataVolta >= dia).sort((a, b) => a.dataIda.localeCompare(b.dataIda));
}

/** Ainda dá para comprar este Passe na viagem? Sem o plano (API antiga), sim. */
export function podeComprarPasse(plano: { plano: string; origem: string } | undefined, passe: "viagem" | "galera") {
  if (!plano) return true;
  if (plano.origem === "assinatura" || plano.plano === "galera") return false;
  return !(passe === "viagem" && plano.plano === "viagem");
}

/** O selo do plano no cartão de Suas viagens. Sem o plano (API antiga), nenhum. */
export function seloDoPlano(v: { plano?: { plano: string; nome: string; origem: string }; esperandoPasse?: boolean }): { texto: string; tom: "piscina" | "sol" | "neutro" } | null {
  if (v.esperandoPasse) return { texto: "Esperando o Passe", tom: "sol" };
  if (!v.plano) return null;
  if (v.plano.origem === "assinatura") return { texto: "Assinatura", tom: "piscina" };
  if (v.plano.origem === "passe") return { texto: v.plano.nome, tom: "piscina" };
  return { texto: "Gratuito", tom: "neutro" };
}
