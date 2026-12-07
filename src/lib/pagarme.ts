// Igual ao viajunto-mobile (src/lib/pagarme.ts). Mudou lá, mude aqui.
// Tokenização do cartão direto na Pagar.me (2.0), como no Órbita. Número e CVV vão do celular
// para a Pagar.me, nunca para a API: a API recebe só o token (60 s, uso único).
// A chave pública vem de `GET /planos`. Igual no viajunto-web.
import type { DadosCartao } from "./cartao";

export class FalhaNoCartao extends Error {}

export async function tokenizarCartao(chavePublica: string, c: DadosCartao): Promise<string> {
  let resposta: Response;
  try {
    resposta = await fetch(`https://api.pagar.me/core/v5/tokens?appId=${encodeURIComponent(chavePublica)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        type: "card",
        card: { number: c.numero.replace(/\D/g, ""), holder_name: c.nome.trim(), exp_month: Number(c.mes), exp_year: Number(c.ano), cvv: c.cvv },
      }),
    });
  } catch {
    throw new FalhaNoCartao("Sem conexão. Confira sua internet e tente de novo.");
  }
  const corpo = (await resposta.json().catch(() => null)) as { id?: string } | null;
  if (!resposta.ok || !corpo?.id) throw new FalhaNoCartao("Não deu para conferir o cartão. Revise os dados e tente de novo.");
  return corpo.id;
}
