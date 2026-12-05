// Igual ao viajunto-mobile (src/lib/dinheiro.ts). Mudou lá, mude aqui. Só formata: a conta é da API.
import type { ChavePix, ResumoDespesa } from "./tipos";

const milhar = (n: string) => n.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** 8450 → "R$ 84,50" */
export function reais(centavos: number): string {
  const [inteiro, frac] = (Math.abs(centavos) / 100).toFixed(2).split(".");
  return `${centavos < 0 ? "-" : ""}R$ ${milhar(inteiro!)},${frac}`;
}

/** Sem os centavos quando dá zero: 1843000 → "R$ 18.430", 8450 → "R$ 84,50". */
export const reaisCurto = (centavos: number) => (centavos % 100 === 0 ? `${centavos < 0 ? "-" : ""}R$ ${milhar(String(Math.abs(centavos) / 100))}` : reais(centavos));

/** Campo de valor: guarda só os números digitados e mostra como dinheiro ("8450" → "84,50"). */
export function digitosParaValor(digitos: string): string {
  const d = digitos.replace(/\D/g, "").replace(/^0+/, "").slice(0, 8);
  if (!d) return "";
  const p = d.padStart(3, "0");
  return `${milhar(p.slice(0, -2))},${p.slice(-2)}`;
}

/** "1.284,50" ou "84,5" → centavos (128450, 8450). Vazio ou inválido → `null`. */
export function paraCentavos(texto: string): number | null {
  const t = texto.trim().replace(/^R\$\s*/, "");
  if (!/^\d{1,3}(\.?\d{3})*(,\d{1,2})?$/.test(t)) return null;
  const [inteiro, frac = ""] = t.replace(/\./g, "").split(",");
  const centavos = Number(inteiro) * 100 + Number(frac.padEnd(2, "0"));
  return centavos > 0 ? centavos : null;
}

/** Como a despesa foi dividida: "igual para 20", "só quem bebe (14)", "só quem participou (4)", "valores por pessoa". */
export function formaDivisao(d: Pick<ResumoDespesa, "divisao" | "grupo" | "participantes">): string {
  if (d.divisao === "igual") return `igual para ${d.participantes}`;
  if (d.divisao === "valores") return "valores por pessoa";
  return d.grupo ? `só ${d.grupo.toLocaleLowerCase("pt-BR")} (${d.participantes})` : `só quem participou (${d.participantes})`;
}

/** Chave Pix sem expor tudo: "Celular terminado em 4321", "CPF terminado em 4725", o e-mail inteiro. */
export function descreverPix(p: ChavePix): string {
  const fim = p.chave.replace(/[^0-9a-z]/gi, "").slice(-4);
  if (p.tipo === "email") return `E-mail ${p.chave}`;
  const nome = { cpf: "CPF", cnpj: "CNPJ", telefone: "Celular", aleatoria: "Chave aleatória" }[p.tipo];
  return `${nome} terminado em ${fim}`;
}
