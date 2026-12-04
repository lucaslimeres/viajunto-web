// Igual ao viajunto-mobile (src/lib/datas.ts). Mudou lá, mude aqui.
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "2027-02-06" → Date local (sem fuso: a data da viagem é só o dia). */
export function paraData(iso: string): Date {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a!, m! - 1, d!);
}

export function paraIso(data: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${data.getFullYear()}-${p(data.getMonth() + 1)}-${p(data.getDate())}`;
}

/** "6 a 10 de fev", "28 de fev a 3 de mar", "30 de dez de 2026 a 2 de jan de 2027". */
export function periodo(ida: string, volta: string): string {
  const a = paraData(ida), b = paraData(volta);
  const ano = (d: Date) => (a.getFullYear() !== b.getFullYear() ? ` de ${d.getFullYear()}` : "");
  if (ida === volta) return `${a.getDate()} de ${MESES[a.getMonth()]}${ano(a)}`;
  if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) return `${a.getDate()} a ${b.getDate()} de ${MESES[b.getMonth()]}`;
  return `${a.getDate()} de ${MESES[a.getMonth()]}${ano(a)} a ${b.getDate()} de ${MESES[b.getMonth()]}${ano(b)}`;
}

/** "6 de fevereiro de 2027" */
export const dataPorExtenso = (iso: string) => {
  const d = paraData(iso);
  return `${d.getDate()} de ${MESES_LONGOS[d.getMonth()]} de ${d.getFullYear()}`;
};

/** Dias até a ida: "Faltam 65 dias", "É amanhã!", "É hoje!", ou o andamento. */
export function contagem(ida: string, volta: string, hoje = new Date()): string {
  const dia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const ms = 24 * 60 * 60 * 1000;
  const falta = Math.round((paraData(ida).getTime() - dia.getTime()) / ms);
  if (falta > 1) return `Faltam ${falta} dias`;
  if (falta === 1) return "É amanhã!";
  if (falta === 0) return "É hoje!";
  return dia <= paraData(volta) ? "Acontecendo agora" : "Já rolou";
}

const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

/** "Sáb" */
export const diaDaSemana = (iso: string) => SEMANA[paraData(iso).getDay()]!;

/** "Sáb 6" */
export const diaCurto = (iso: string) => `${diaDaSemana(iso)} ${paraData(iso).getDate()}`;

/** "14:00" → "14h", "09:30" → "9h30" */
export function horaCurta(hora: string): string {
  const [h, m] = hora.split(":");
  return `${Number(h)}h${m === "00" ? "" : m}`;
}

/** "Sáb 6 · 14h", só o dia, só a hora, ou null. */
export function diaEHora(data: string | null, hora: string | null): string | null {
  const partes = [data ? diaCurto(data) : null, hora ? horaCurta(hora) : null].filter(Boolean);
  return partes.length ? partes.join(" · ") : null;
}

/** Número de diárias (noites) entre a ida e a volta. */
export const diarias = (ida: string, volta: string) => Math.round((paraData(volta).getTime() - paraData(ida).getTime()) / (24 * 60 * 60 * 1000));

const p2 = (n: number) => String(n).padStart(2, "0");
const mesmoDia = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const ontemDe = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);

/** Grupo da lista de notificações: "Hoje", "Ontem" ou "Antes". */
export function grupoDoDia(instante: string, agora = new Date()): "Hoje" | "Ontem" | "Antes" {
  const d = new Date(instante);
  if (mesmoDia(d, agora)) return "Hoje";
  if (mesmoDia(d, ontemDe(agora))) return "Ontem";
  return "Antes";
}

/** Quando foi: "Agora", "Há 12 min", "Há 2 h", "Ontem, 22:14" ou "3 de dez, 18:40". */
export function quando(instante: string, agora = new Date()): string {
  const d = new Date(instante);
  const minutos = Math.floor((agora.getTime() - d.getTime()) / 60_000);
  const hora = `${p2(d.getHours())}:${p2(d.getMinutes())}`;
  if (minutos < 1) return "Agora";
  if (mesmoDia(d, agora)) return minutos < 60 ? `Há ${minutos} min` : `Há ${Math.floor(minutos / 60)} h`;
  if (mesmoDia(d, ontemDe(agora))) return `Ontem, ${hora}`;
  const ano = d.getFullYear() !== agora.getFullYear() ? ` de ${d.getFullYear()}` : "";
  return `${d.getDate()} de ${MESES[d.getMonth()]}${ano}, ${hora}`;
}
