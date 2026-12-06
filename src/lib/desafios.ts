// Igual ao viajunto-mobile (src/lib/desafios.ts). Mudou lá, mude aqui.
// Textos e regras de tela dos desafios e votações (1.6).
// A apuração (votos, porcentagem, quem venceu) vem pronta da API.
import type { Desafio, MomentoDesafio, ProvaDesafio, TipoDesafio } from "./tipos";

/** Ideias prontas para o título, como no protótipo. */
export const IDEIAS: Record<TipoDesafio, readonly string[]> = {
  votacao: ["Quem foi o mais proativo?", "Melhor momento da viagem", "Quem dormiu primeiro?", "Qual praia amanhã?"],
  desafio: ["Primeiro a entrar no mar", "Acordar antes das 8h", "Foto com o bloco inteiro", "Cozinhar o almoço"],
};

export const MOMENTOS: readonly { valor: MomentoDesafio; titulo: string }[] = [
  { valor: "antes", titulo: "Antes" },
  { valor: "durante", titulo: "Durante" },
  { valor: "depois", titulo: "Depois" },
];

const MOMENTO_TOPO: Record<MomentoDesafio, string> = { antes: "ANTES DA VIAGEM", durante: "DURANTE A VIAGEM", depois: "DEPOIS DA VIAGEM" };

/** Prazos que dá para escolher ao criar. `null`: sem prazo (encerra quando todo mundo vota ou na mão). */
export const PRAZOS: readonly { valor: string; titulo: string; horas: number | null }[] = [
  { valor: "sem", titulo: "Sem prazo", horas: null },
  { valor: "1h", titulo: "1 hora", horas: 1 },
  { valor: "1d", titulo: "1 dia", horas: 24 },
  { valor: "3d", titulo: "3 dias", horas: 72 },
];

/** O `encerraEm` do prazo escolhido, a partir de agora. */
export function encerraEm(valor: string, agora = new Date()): string | null {
  const horas = PRAZOS.find((p) => p.valor === valor)?.horas ?? null;
  return horas === null ? null : new Date(agora.getTime() + horas * 60 * 60 * 1000).toISOString();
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
