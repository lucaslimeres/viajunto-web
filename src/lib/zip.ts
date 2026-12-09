// Um .zip sem compressão (método "store"), para juntar as fotos baixadas da galeria sem lib
// nova: JPEG já vem comprimido, então comprimir de novo não ganha quase nada.

const TABELA = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(dados: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of dados) c = (TABELA[(c ^ b) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Junta os arquivos num .zip. Nomes repetidos não acontecem (a API numera). */
export function bytesDoZip(arquivos: { nome: string; dados: Uint8Array }[]): Uint8Array {
  const texto = new TextEncoder();
  const partes: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let posicao = 0;
  for (const a of arquivos) {
    const nome = texto.encode(a.nome);
    const crc = crc32(a.dados);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // nome em UTF-8
    local.setUint32(14, crc, true);
    local.setUint32(18, a.dados.length, true);
    local.setUint32(22, a.dados.length, true);
    local.setUint16(26, nome.length, true);
    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true);
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint16(8, 0x0800, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, a.dados.length, true);
    dir.setUint32(24, a.dados.length, true);
    dir.setUint16(28, nome.length, true);
    dir.setUint32(42, posicao, true);
    partes.push(new Uint8Array(local.buffer), nome, a.dados);
    central.push(new Uint8Array(dir.buffer), nome);
    posicao += 30 + nome.length + a.dados.length;
  }
  const tamanhoCentral = central.reduce((t, c) => t + c.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true);
  fim.setUint16(8, arquivos.length, true);
  fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamanhoCentral, true);
  fim.setUint32(16, posicao, true);
  const tudo = [...partes, ...central, new Uint8Array(fim.buffer)];
  const saida = new Uint8Array(tudo.reduce((t, p) => t + p.length, 0));
  let i = 0;
  for (const p of tudo) {
    saida.set(p, i);
    i += p.length;
  }
  return saida;
}

export const montarZip = (arquivos: { nome: string; dados: Uint8Array }[]) =>
  new Blob([bytesDoZip(arquivos) as BlobPart], { type: "application/zip" });
