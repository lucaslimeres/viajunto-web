// Igual ao viajunto-mobile (src/lib/links.ts).

/** Busca do endereço no Google Maps: abre o app de mapas no celular e o site no computador. */
export const linkMapa = (endereco: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`;

/** Conversa no WhatsApp. Telefone sem código do país (10 ou 11 números) ganha o 55 do Brasil. */
export function linkWhatsApp(telefone: string): string | null {
  const numeros = telefone.replace(/\D/g, "");
  if (numeros.length < 10) return null;
  return `https://wa.me/${numeros.length <= 11 ? `55${numeros}` : numeros}`;
}

/** Link de notificação: só abre telas do próprio app que vieram da API (`/viagens/...`, e os avisos da conta: `/compras` e `/assinatura`). */
export const linkValido = (link: unknown): link is string => typeof link === "string" && /^\/(viagens\/[\w-]+(\/[\w-]+)*|compras|assinatura)$/.test(link);
