// Preparar e enviar as fotos da galeria e das provas no site (1.7). O app tem o dele (câmera e
// expo-image-manipulator); aqui é o arquivo escolhido, o EXIF lido à mão e o canvas.
import { useSyncExternalStore } from "react";
import { api, ApiError, mensagemErro, subirArquivo } from "@/lib/api";
import { dataDoExif, medidas, POR_VEZ, QUALIDADE, TAMANHOS } from "@/lib/fotos";
import type { Acomodacoes, Foto, Usuario } from "@/lib/tipos";
import type { Recorte } from "@/lib/recorte";

/** Lê o horário em que a foto foi tirada (EXIF `DateTimeOriginal` e o fuso) de um JPEG. */
export function horarioDoJpeg(buffer: ArrayBuffer): string | null {
  try {
    const v = new DataView(buffer);
    if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return null;
    for (let o = 2; o + 4 <= v.byteLength;) {
      const marca = v.getUint16(o);
      if (marca === 0xffe1 && v.getUint32(o + 4) === 0x45786966)
        return lerTiff(v, o + 10);
      if ((marca & 0xff00) !== 0xff00 || marca === 0xffda) return null;
      o += 2 + v.getUint16(o + 2);
    }
  } catch {
    // EXIF cortado ou estranho: fica sem horário.
  }
  return null;
}

function lerTiff(v: DataView, t: number): string | null {
  const le = v.getUint16(t) === 0x4949;
  const u16 = (p: number) => v.getUint16(p, le);
  const u32 = (p: number) => v.getUint32(p, le);
  const tags = (ifd: number) => {
    const mapa = new Map<number, number>();
    const n = u16(t + ifd);
    for (let i = 0; i < n; i++)
      mapa.set(u16(t + ifd + 2 + i * 12), t + ifd + 2 + i * 12);
    return mapa;
  };
  const texto = (e: number | undefined) => {
    if (e === undefined) return undefined;
    const n = u32(e + 4);
    const inicio = n > 4 ? t + u32(e + 8) : e + 8;
    let s = "";
    for (let i = 0; i < n; i++) {
      const c = v.getUint8(inicio + i);
      if (!c) break;
      s += String.fromCharCode(c);
    }
    return s;
  };
  const ifd0 = tags(u32(t + 4));
  const ponteiro = ifd0.get(0x8769);
  if (ponteiro === undefined) return dataDoExif(texto(ifd0.get(0x0132)));
  const exif = tags(u32(ponteiro + 8));
  return dataDoExif(
    texto(exif.get(0x9003) ?? exif.get(0x9004)),
    texto(exif.get(0x9011)),
  );
}

export type Preparada = {
  foto: Blob;
  miniatura: Blob;
  largura: number;
  altura: number;
  tiradaEm: string | null;
  previa: string;
};

async function jpeg(imagem: ImageBitmap, lado: number, qualidade: number) {
  const m = medidas(imagem.width, imagem.height, lado);
  const canvas = document.createElement("canvas");
  canvas.width = m.largura;
  canvas.height = m.altura;
  canvas.getContext("2d")!.drawImage(imagem, 0, 0, m.largura, m.altura);
  const blob = await new Promise<Blob | null>((ok) =>
    canvas.toBlob(ok, "image/jpeg", qualidade),
  );
  if (!blob)
    throw new ApiError(
      0,
      "Não deu para ler essa foto. Tente outra.",
      "foto_invalida",
    );
  return { blob, ...m };
}

/** Lê o horário, gira pela orientação da foto e reduz para 2048 px e 480 px, em JPEG. */
export async function prepararFoto(arquivo: File): Promise<Preparada> {
  const tiradaEm = horarioDoJpeg(
    await arquivo.slice(0, 256 * 1024).arrayBuffer(),
  );
  let imagem: ImageBitmap;
  try {
    imagem = await createImageBitmap(arquivo, {
      imageOrientation: "from-image",
    });
  } catch {
    throw new ApiError(
      0,
      "Esse arquivo não é uma foto que o navegador abre. Use JPG ou PNG.",
      "foto_invalida",
    );
  }
  const foto = await jpeg(imagem, TAMANHOS.foto, QUALIDADE.foto);
  const miniatura = await jpeg(imagem, TAMANHOS.miniatura, QUALIDADE.miniatura);
  imagem.close();
  return {
    foto: foto.blob,
    miniatura: miniatura.blob,
    largura: foto.largura,
    altura: foto.altura,
    tiradaEm,
    previa: URL.createObjectURL(miniatura.blob),
  };
}

/** Pede os links à API, manda a foto e a miniatura direto para o armazenamento e avisa que terminou. */
export async function enviarFoto(
  viagemId: string,
  p: Preparada,
  extra: { legenda?: string | null; desafioId?: string | null } = {},
): Promise<Foto> {
  const { id, envio } = await api.comecarFoto(viagemId, {
    largura: p.largura,
    altura: p.altura,
    tiradaEm: p.tiradaEm,
    legenda: extra.legenda || null,
    desafioId: extra.desafioId ?? null,
  });
  await subirArquivo(envio.foto, p.foto, envio.tipo);
  await subirArquivo(envio.miniatura, p.miniatura, envio.tipo);
  return api.fotoPronta(viagemId, id);
}

/** Uma foto da acomodação (decisão 40): mesmo preparo da galeria, com o título opcional. */
export async function enviarFotoDaAcomodacao(viagemId: string, acomodacaoId: string, p: Preparada, titulo: string | null): Promise<Acomodacoes> {
  const { id, envio } = await api.comecarFotoAcomodacao(viagemId, acomodacaoId, { largura: p.largura, altura: p.altura, titulo: titulo || null });
  await subirArquivo(envio.foto, p.foto, envio.tipo);
  await subirArquivo(envio.miniatura, p.miniatura, envio.tipo);
  return api.fotoAcomodacaoPronta(viagemId, acomodacaoId, id);
}

/** Andamento do envio da galeria, por viagem. Continua se a pessoa trocar de página no site. */
export type Andamento = {
  total: number;
  feitas: number;
  falhas: number;
  erro: string | null;
  enviando: boolean;
};

const andamentos = new Map<string, Andamento>();
const filas = new Map<string, File[]>();
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((o) => o());
const mudar = (viagemId: string, a: Partial<Andamento>) => {
  andamentos.set(viagemId, {
    ...(andamentos.get(viagemId) ?? {
      total: 0,
      feitas: 0,
      falhas: 0,
      erro: null,
      enviando: false,
    }),
    ...a,
  });
  avisar();
};

export function useAndamento(viagemId: string): Andamento | null {
  return useSyncExternalStore(
    (o) => (ouvintes.add(o), () => void ouvintes.delete(o)),
    () => andamentos.get(viagemId) ?? null,
  );
}

export function limparAndamento(viagemId: string) {
  if (andamentos.get(viagemId)?.enviando) return;
  andamentos.delete(viagemId);
  avisar();
}

/** Põe as fotos na fila (até 30 por vez) e envia uma de cada vez. `aoEnviar` roda a cada foto pronta. */
export function enviarNaGaleria(
  viagemId: string,
  arquivos: File[],
  aoEnviar: (f: Foto) => void,
) {
  const novos = arquivos.slice(0, POR_VEZ);
  if (!novos.length) return;
  const fila = filas.get(viagemId) ?? [];
  fila.push(...novos);
  filas.set(viagemId, fila);
  const atual = andamentos.get(viagemId);
  if (atual?.enviando)
    return mudar(viagemId, { total: atual.total + novos.length });
  mudar(viagemId, {
    total: novos.length,
    feitas: 0,
    falhas: 0,
    erro: null,
    enviando: true,
  });
  void (async () => {
    for (let f = fila.shift(); f; f = fila.shift()) {
      try {
        const p = await prepararFoto(f);
        URL.revokeObjectURL(p.previa);
        aoEnviar(await enviarFoto(viagemId, p));
        mudar(viagemId, { feitas: andamentos.get(viagemId)!.feitas + 1 });
      } catch (e) {
        mudar(viagemId, {
          falhas: andamentos.get(viagemId)!.falhas + 1,
          erro: mensagemErro(e, "Uma foto não subiu. Tente de novo."),
        });
      }
    }
    mudar(viagemId, { enviando: false });
  })();
}

/** Texto do aviso: "Enviando 3 de 12 fotos…", "12 fotos na galeria!", ou o erro. Igual ao app. */
export function textoAndamento(a: Andamento): string {
  const atual = Math.min(a.feitas + a.falhas + 1, a.total);
  if (a.enviando)
    return `Enviando ${atual} de ${a.total} ${a.total === 1 ? "foto" : "fotos"}…`;
  if (a.falhas)
    return `${a.falhas} de ${a.total} não ${a.falhas === 1 ? "subiu" : "subiram"}. ${a.erro ?? ""}`.trim();
  return a.feitas === 1 ? "Foto na galeria!" : `${a.feitas} fotos na galeria!`;
}

/** Lado da foto de perfil, em pixels: quadrada, cortada no meio. */
export const LADO_PERFIL = 512;

/** Corta no meio em quadrado, reduz para 512 px, manda direto para o armazenamento e confirma. Igual ao app. */
/** Sem `recorte`, o quadrado do meio; com ele (decisão 45), o pedaço que a pessoa ajustou. */
export async function enviarFotoDePerfil(arquivo: File, recorte?: Recorte): Promise<Usuario> {
  let imagem: ImageBitmap;
  try {
    imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  } catch {
    throw new ApiError(0, "Esse arquivo não é uma foto que o navegador abre. Use JPG ou PNG.", "foto_invalida");
  }
  const lado = Math.min(recorte?.lado ?? Infinity, imagem.width, imagem.height);
  const x = recorte ? Math.min(Math.max(0, recorte.x), imagem.width - lado) : (imagem.width - lado) / 2;
  const y = recorte ? Math.min(Math.max(0, recorte.y), imagem.height - lado) : (imagem.height - lado) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = LADO_PERFIL;
  canvas.height = LADO_PERFIL;
  canvas.getContext("2d")!.drawImage(imagem, x, y, lado, lado, 0, 0, LADO_PERFIL, LADO_PERFIL);
  imagem.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
  if (!blob) throw new ApiError(0, "Não deu para ler essa foto. Tente outra.", "foto_invalida");
  const { envio } = await api.comecarFotoPerfil();
  await subirArquivo(envio.foto, blob, envio.tipo);
  return api.fotoPerfilPronta();
}
