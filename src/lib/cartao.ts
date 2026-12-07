// Igual ao viajunto-mobile (src/lib/cartao.ts). Mudou lá, mude aqui.
// Máscaras e conferência do formulário de cartão (2.0), como no Órbita. Igual no viajunto-web.
// O cartão vai direto para a Pagar.me (lib/pagarme.ts) e nunca passa pela API: isto só barra
// erro de digitação antes de gastar uma tokenização. Quem diz se o cartão vale é a Pagar.me.

export type DadosCartao = { numero: string; nome: string; mes: string; ano: string; cvv: string };

/** Só números, até 19, em grupos de 4: "0000 0000 0000 0000". */
export function mascararNumeroCartao(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 19);
  return d.replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** Nome impresso: só letras (com acento) e espaços, em maiúsculas, até 26 letras. */
export function limparNomeCartao(valor: string): string {
  return valor
    .replace(/[^A-Za-zÀ-ÿ\s]/g, "")
    .replace(/\s{2,}/g, " ")
    .toUpperCase()
    .slice(0, 26);
}

export const soDigitos = (valor: string, max: number) => valor.replace(/\D/g, "").slice(0, max);

/** CVV de 3 números; só o American Express (começa com 34 ou 37) usa 4. */
export const tamanhoCvv = (numero: string): 3 | 4 => (/^3[47]/.test(numero.replace(/\D/g, "")) ? 4 : 3);

/** Dígito verificador do número do cartão (Luhn). */
export function luhnValido(numero: string): boolean {
  let soma = 0;
  let dobrar = false;
  for (let i = numero.length - 1; i >= 0; i--) {
    let d = Number(numero[i]);
    if (dobrar) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    soma += d;
    dobrar = !dobrar;
  }
  return soma % 10 === 0;
}

/** A primeira coisa errada no formulário, ou `null`. */
export function conferirCartao(c: DadosCartao, hoje: Date = new Date()): string | null {
  const numero = c.numero.replace(/\D/g, "");
  if (numero.length < 13 || numero.length > 19) return "Falta número no cartão.";
  if (!luhnValido(numero)) return "Esse número de cartão não fecha. Confira os dígitos.";
  if (c.nome.trim().length < 2) return "Escreva o nome como está no cartão.";
  const mes = Number(c.mes);
  if (c.mes.length !== 2 || mes < 1 || mes > 12) return "Mês de validade inválido (01 a 12).";
  if (c.ano.length !== 2) return "Ano de validade com 2 números (ex.: 30).";
  const ano = 2000 + Number(c.ano);
  if (ano < hoje.getFullYear() || (ano === hoje.getFullYear() && mes < hoje.getMonth() + 1)) return "Esse cartão já venceu.";
  const cvv = tamanhoCvv(numero);
  if (c.cvv.length !== cvv) return `O código de segurança tem ${cvv} números.`;
  return null;
}

const BANDEIRAS: Record<string, string> = { visa: "Visa", mastercard: "Mastercard", amex: "Amex", elo: "Elo", hipercard: "Hipercard", diners: "Diners", discover: "Discover", jcb: "JCB" };

/** "Visa •••• 4242". */
export function descreverCartao(c: { bandeira: string | null; final: string | null }): string {
  const bandeira = c.bandeira ? (BANDEIRAS[c.bandeira.toLowerCase()] ?? c.bandeira) : "Cartão";
  return c.final ? `${bandeira} •••• ${c.final}` : bandeira;
}
