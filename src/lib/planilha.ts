// A lista de compras por planilha (2.1, planos pagos). A API confere o formato: só .xlsx, com as
// colunas Item, Quantidade e Responsável, nessa ordem. Aqui só barra antes o que já se sabe que vai
// voltar (outro tipo de arquivo ou grande demais). `conferirArquivo` é igual ao do app.
import { baixarArquivo } from "./api";

/** O tamanho máximo da planilha (o mesmo da API). */
export const MAXIMO_BYTES = 1024 * 1024;
export const ERRO_FORMATO = "Envie a planilha em Excel (.xlsx), no modelo da lista.";
export const ACEITA_XLSX = ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Confere o nome e o tamanho do arquivo escolhido (igual no app). */
export function conferirArquivo(nome: string, tamanho: number | null | undefined): string | null {
  if (!/\.xlsx$/i.test(nome.trim())) return ERRO_FORMATO;
  if (tamanho != null && tamanho > MAXIMO_BYTES) return "A planilha pode ter até 1 MB.";
  if (tamanho === 0) return "Essa planilha está vazia.";
  return null;
}

/** O arquivo em base64, para mandar no JSON. */
export async function paraBase64(arquivo: Blob): Promise<string> {
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  let binario = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binario);
}

/** Baixa o modelo em Excel, com o token. */
export async function baixarModelo(viagemId: string): Promise<void> {
  const { arquivo, nome } = await baixarArquivo(`/viagens/${encodeURIComponent(viagemId)}/compras/modelo`, "lista-de-compras-viajunto.xlsx");
  const url = URL.createObjectURL(arquivo);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
