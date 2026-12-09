// Baixar as fotos da galeria pelo navegador (item 5 da lista antes do build 2.1). A API dá os
// links assinados, com o nome do arquivo e "attachment"; a foto vem direto do armazenamento.
// Uma foto: o próprio link baixa. Todas: um .zip montado aqui; se o armazenamento não deixar o
// site ler (CORS), cai para baixar uma por uma.
import { api } from "@/lib/api";
import { montarZip } from "@/lib/zip";

function baixarLink(href: string, nome: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = nome;
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
}

/** Baixa uma foto. */
export async function baixarFoto(viagemId: string, fotoId: string) {
  const { fotos } = await api.linksParaBaixar(viagemId, fotoId);
  for (const f of fotos) baixarLink(f.url, f.nome);
}

/** Baixa todas num .zip ("viajunto-<viagem>.zip"). Devolve quantas foram. */
export async function baixarTodas(viagemId: string, aoAvancar?: (feitas: number, total: number) => void): Promise<number> {
  const { fotos } = await api.linksParaBaixar(viagemId);
  if (!fotos.length) return 0;
  aoAvancar?.(0, fotos.length);
  const arquivos: { nome: string; dados: Uint8Array }[] = [];
  try {
    for (const f of fotos) {
      const resposta = await fetch(f.url);
      if (!resposta.ok) throw new Error("falhou");
      arquivos.push({ nome: f.nome, dados: new Uint8Array(await resposta.arrayBuffer()) });
      aoAvancar?.(arquivos.length, fotos.length);
    }
  } catch {
    // Sem acesso direto ao arquivo: o navegador baixa cada uma pelo link.
    for (const f of fotos) {
      baixarLink(f.url, f.nome);
      await new Promise((r) => setTimeout(r, 300));
    }
    return fotos.length;
  }
  const zip = URL.createObjectURL(montarZip(arquivos));
  const base = (fotos[0]?.nome ?? "").replace(/-\d{4}-\d{2}-\d{2}_\d{2}h\d{2}-\d+\.jpg$/, "");
  baixarLink(zip, `${base || "viajunto-fotos"}.zip`);
  setTimeout(() => URL.revokeObjectURL(zip), 60_000);
  return fotos.length;
}

export const textoBaixadas = (n: number) => (n === 1 ? "Foto baixada!" : `${n} fotos baixadas!`);
