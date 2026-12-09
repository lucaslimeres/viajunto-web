// Igual ao viajunto-mobile (src/lib/desafios.ts). Mudou lá, mude aqui.
// Textos e regras de tela dos desafios e votações (1.6).
// A apuração (votos, porcentagem, quem venceu) vem pronta da API.
import type { Desafio, MomentoDesafio, ProvaDesafio, TipoDesafio } from "./tipos";

/**
 * Sugestões prontas para o título, 6 de cada. No Gratuito, o título sai só delas (a API confere,
 * com a mesma lista); nos planos pagos, também dá para escrever.
 */
export const IDEIAS: Record<TipoDesafio, readonly string[]> = {
  votacao: ["Quem foi o mais proativo?", "Melhor momento da viagem", "Quem dormiu primeiro?", "Qual praia amanhã?", "Quem mais se atrasou?", "Quem tirou a melhor foto?"],
  desafio: ["Primeiro a entrar no mar", "Acordar antes das 8h", "Foto com o bloco inteiro", "Cozinhar o almoço", "Ver o pôr do sol com a galera toda", "Provar uma comida típica"],
};

/** O aviso do Gratuito na tela de criar. */
export const SO_SUGESTOES = "No Gratuito, escolha uma das sugestões. Para escrever a sua, libere a viagem com um Passe ou a Assinatura.";

export const MOMENTOS: readonly { valor: MomentoDesafio; titulo: string }[] = [
  { valor: "antes", titulo: "Antes" },
  { valor: "durante", titulo: "Durante" },
  { valor: "depois", titulo: "Depois" },
];

const MOMENTO_TOPO: Record<MomentoDesafio, string> = { antes: "ANTES DA VIAGEM", durante: "DURANTE A VIAGEM", depois: "DEPOIS DA VIAGEM" };

/** O prazo ao criar: sem prazo (encerra quando todo mundo vota ou na mão) ou num dia e hora. */
export const PRAZOS: readonly { valor: "sem" | "data"; titulo: string }[] = [
  { valor: "sem", titulo: "Sem prazo" },
  { valor: "data", titulo: "Data e hora" },
];

/**
 * O `encerraEm` do prazo escolhido (o dia e a hora no fuso do aparelho), ou o erro para a tela.
 * Sem prazo: `null`.
 */
export function encerraEm(prazo: "sem" | "data", dia: string, hora: string, agora = new Date()): { encerraEm: string | null; erro?: { dia?: string; hora?: string } } {
  if (prazo === "sem") return { encerraEm: null };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return { encerraEm: null, erro: { dia: "Escolha o dia do prazo." } };
  const h = hora.trim().match(/^(\d{1,2})(?::|h)?(\d{2})?$/);
  if (!h || Number(h[1]) > 23 || Number(h[2] ?? 0) > 59) return { encerraEm: null, erro: { hora: "Informe o horário, como 20:00." } };
  const [a, m, d] = dia.split("-").map(Number) as [number, number, number];
  const quando = new Date(a, m - 1, d, Number(h[1]), Number(h[2] ?? 0));
  if (quando.getTime() <= agora.getTime()) return { encerraEm: null, erro: { hora: "O prazo precisa ser no futuro." } };
  return { encerraEm: quando.toISOString() };
}

/** Como provar o desafio (1.7): foto (vence quem tirou primeiro) ou o grupo decide (votação). */
export const PROVAS: readonly { valor: ProvaDesafio; titulo: string; ajuda: string }[] = [
  { valor: "foto", titulo: "Foto", ajuda: "Cada um manda uma foto como prova. Vence quem tirou a foto primeiro: vale o horário da foto, não o do envio." },
  { valor: "grupo", titulo: "O grupo decide", ajuda: "A galera vota em quem cumpriu o desafio. O resultado é revelado junto, como numa votação." },
];

/** Opções escritas de uma votação. */
export const OPCOES = { min: 2, max: 8 } as const;

const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"] as const;
const p2 = (n: number) => String(n).padStart(2, "0");
const mesmoDia = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const hora = (d: Date) => (d.getMinutes() ? `${d.getHours()}h${p2(d.getMinutes())}` : `${d.getHours()}h`);

/** "Encerra hoje, 20h", "Encerra amanhã, 9h30", "Encerra sex, 20h" ou "Encerra 12/02, 20h". */
export function textoPrazo(instante: string, agora = new Date()): string {
  const d = new Date(instante);
  const amanha = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1);
  const dias = (d.getTime() - agora.getTime()) / (24 * 60 * 60 * 1000);
  const dia = mesmoDia(d, agora) ? "hoje" : mesmoDia(d, amanha) ? "amanhã" : dias < 6 ? SEMANA[d.getDay()]! : `${p2(d.getDate())}/${p2(d.getMonth() + 1)}`;
  return `Encerra ${dia}, ${hora(d)}`;
}

/** "VOTAÇÃO · DURANTE A VIAGEM"; no desafio com foto, "DESAFIO · VALE FOTO COMO PROVA". */
export const topo = (d: Pick<Desafio, "tipo" | "quando"> & { prova?: Desafio["prova"] }) =>
  d.prova === "foto" ? "DESAFIO · VALE FOTO COMO PROVA" : `${d.tipo === "desafio" ? "DESAFIO" : "VOTAÇÃO"} · ${MOMENTO_TOPO[d.quando]}`;

/** "3 de 4 votaram"; no desafio com foto, "3 de 4 mandaram prova". */
export const participacao = (d: Pick<Desafio, "votaram" | "membros"> & { prova?: Desafio["prova"] }) =>
  d.prova === "foto" ? `${d.votaram} de ${d.membros} ${d.votaram === 1 ? "mandou" : "mandaram"} prova` : `${d.votaram} de ${d.membros} ${d.votaram === 1 ? "votou" : "votaram"}`;

/** Quem está na frente (ou venceu) o desafio com foto: a primeira prova que veio da API. */
export const naFrente = (d: Pick<Desafio, "provas">) => d.provas?.[0]?.foto.autor ?? null;

export const votos = (n: number) => `${n} ${n === 1 ? "voto" : "votos"}`;

/** A linha de baixo de cada item da lista. */
export function resumo(d: Desafio, agora = new Date()): string {
  const tipo = d.tipo === "desafio" ? "Desafio" : "Votação";
  if (d.prova === "foto") {
    const primeiro = naFrente(d);
    if (d.status === "revelada") return primeiro ? `Desafio · ${primeiro.nome} tirou a foto primeiro` : "Desafio · ninguém mandou prova";
    return `Desafio com foto · ${participacao(d)}${d.encerraEm ? ` · ${textoPrazo(d.encerraEm, agora).toLowerCase()}` : ""}`;
  }
  if (d.status === "revelada") {
    const vencedores = d.resultado?.opcoes.filter((o) => o.vencedor) ?? [];
    return vencedores.length ? `${tipo} · deu ${vencedores.map((o) => o.texto).join(" e ")}` : `${tipo} · ninguém votou`;
  }
  if (d.status === "encerrada") return `${tipo} · encerrou, falta revelar`;
  return `${tipo} · ${participacao(d)}${d.encerraEm ? ` · ${textoPrazo(d.encerraEm, agora).toLowerCase()}` : ""}`;
}

/** Texto para mandar o resultado no WhatsApp. */
export function textoResultado(d: Desafio): string {
  if (d.prova === "foto") {
    const primeiro = naFrente(d);
    return primeiro ? `${d.titulo} ${primeiro.nome} tirou a foto primeiro e levou! Resultado no Viajunto.` : `${d.titulo} Ninguém mandou prova dessa vez. Bora pra próxima no Viajunto!`;
  }
  const vencedores = d.resultado?.opcoes.filter((o) => o.vencedor) ?? [];
  if (!vencedores.length) return `${d.titulo} Ninguém votou dessa vez. Bora pra próxima no Viajunto!`;
  const v = vencedores[0]!;
  const quem = vencedores.length > 1 ? `Empate entre ${vencedores.map((o) => o.texto).join(" e ")}` : `Deu ${v.texto}`;
  return `${d.titulo} ${quem}, com ${votos(v.votos)} (${v.porcentagem}%)! Resultado revelado no Viajunto.`;
}
