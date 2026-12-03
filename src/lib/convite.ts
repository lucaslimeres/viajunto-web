// Igual ao viajunto-mobile (src/lib/convite.ts). Mudou lá, mude aqui.
export const TAMANHO_CODIGO = 8;

/** Aceita o código puro ("vj7k 2mpq", "VJ7K-2MPQ") ou o link inteiro (".../c/VJ7K2MPQ"). */
export function extrairCodigo(texto: string): string | null {
  const doLink = texto.match(/\/c\/([A-Za-z0-9-]+)/);
  const bruto = (doLink?.[1] ?? texto).toUpperCase().replace(/[^A-Z0-9]/g, "");
  return bruto.length === TAMANHO_CODIGO ? bruto : null;
}

/** "VJ7K2MPQ" → "VJ7K-2MPQ", para ler e ditar. */
export const formatarCodigo = (codigo: string) => (codigo.length === 8 ? `${codigo.slice(0, 4)}-${codigo.slice(4)}` : codigo);

export function mensagemConvite(nomeViagem: string, link: string, codigo: string) {
  return `Bora? Entra na viagem "${nomeViagem}" no Viajunto: ${link}\n\nSe pedir, o código é ${formatarCodigo(codigo)}.`;
}
