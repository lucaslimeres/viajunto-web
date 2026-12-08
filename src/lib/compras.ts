import type { MinhaCompra } from "./tipos";

// Minhas compras (decisão 32). Igual ao do viajunto-mobile: mudou lá, mude aqui.

/** "07/12/2026, 14:30", no fuso de quem olha. */
export const dataCompra = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** A cor do selo: piscina para paga, amarelo para pedido em análise, coral para reembolso e areia para recusado. */
export function tomDaCompra(c: Pick<MinhaCompra, "situacao" | "cancelamento">): "piscina" | "sol" | "coral" | "areia" {
  if (c.cancelamento?.situacao === "pedido") return "sol";
  if (c.cancelamento?.situacao === "recusado") return "areia";
  if (c.situacao === "estornada" || c.cancelamento?.situacao === "aprovado") return "coral";
  return "piscina";
}
