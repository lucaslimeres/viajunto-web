import { describe, expect, it } from "vitest";
import { horarioDoJpeg } from "@/features/viagens/envio-fotos";
import { dataDoExif, filtrar, filtrosDaGaleria, medidas, quandoFoi, resumoGaleria, textoDaFoto } from "@/lib/fotos";

/** Um JPEG mínimo com o bloco EXIF: data em que a foto foi tirada e, se tiver, o fuso. */
function jpegComExif(data: string, fuso?: string, littleEndian = true) {
  const tags: [number, string][] = [[0x9003, `${data}\0`]];
  if (fuso) tags.push([0x9011, `${fuso}\0`]);
  const tiff = new DataView(new ArrayBuffer(200));
  const u16 = (o: number, v: number) => tiff.setUint16(o, v, littleEndian);
  const u32 = (o: number, v: number) => tiff.setUint32(o, v, littleEndian);
  tiff.setUint16(0, littleEndian ? 0x4949 : 0x4d4d);
  u16(2, 42);
  u32(4, 8);
  // IFD0: só o ponteiro para o IFD do EXIF.
  u16(8, 1);
  u16(10, 0x8769);
  u16(12, 4);
  u32(14, 1);
  u32(18, 26);
  u32(22, 0);
  // IFD do EXIF, com os textos depois dele.
  u16(26, tags.length);
  let dados = 26 + 2 + tags.length * 12 + 4;
  tags.forEach(([tag, texto], i) => {
    const e = 28 + i * 12;
    u16(e, tag);
    u16(e + 2, 2);
    u32(e + 4, texto.length);
    u32(e + 8, dados);
    for (let j = 0; j < texto.length; j++) tiff.setUint8(dados + j, texto.charCodeAt(j));
    dados += texto.length;
  });
  const bytes = new Uint8Array(4 + 2 + 2 + 6 + dados + 2);
  const v = new DataView(bytes.buffer);
  v.setUint16(0, 0xffd8);
  v.setUint16(2, 0xffe1);
  v.setUint16(4, 2 + 6 + dados);
  bytes.set([0x45, 0x78, 0x69, 0x66, 0, 0], 6);
  bytes.set(new Uint8Array(tiff.buffer, 0, dados), 12);
  v.setUint16(12 + dados, 0xffd9);
  return bytes.buffer;
}

describe("horário da foto no site", () => {
  it("lê o DateTimeOriginal e o fuso do EXIF do JPEG", () => {
    expect(horarioDoJpeg(jpegComExif("2027:02:07 06:05:12", "-03:00"))).toBe("2027-02-07T09:05:12.000Z");
    expect(horarioDoJpeg(jpegComExif("2027:02:07 06:05:12", "-03:00", false))).toBe("2027-02-07T09:05:12.000Z");
    expect(horarioDoJpeg(jpegComExif("2027:02:07 06:05:12"))).toBe(new Date(2027, 1, 7, 6, 5, 12).toISOString());
  });

  it("sem EXIF ou sem JPEG, fica sem horário", () => {
    expect(horarioDoJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2]).buffer)).toBeNull();
    expect(horarioDoJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47]).buffer)).toBeNull();
    expect(horarioDoJpeg(jpegComExif("0000:00:00 00:00:00"))).toBeNull();
  });
});

describe("galeria", () => {
  it("conta, filtra por dia e escreve os textos como no app", () => {
    expect(resumoGaleria(412, 17)).toBe("412 fotos de 17 pessoas");
    const f = (dia: number, curti = false) => ({ tiradaEm: new Date(2027, 1, dia, 15).toISOString(), curti });
    expect(filtrosDaGaleria([f(7, true), f(6)]).map((x) => x.titulo)).toEqual(["Todas", "Sábado", "Domingo", "Favoritas"]);
    expect(filtrar([f(7, true), f(6)], "favoritas")).toHaveLength(1);
    expect(medidas(4032, 3024, 2048)).toEqual({ largura: 2048, altura: 1536 });
    expect(dataDoExif("2027:02:07 06:05:12", "+00:00")).toBe("2027-02-07T06:05:12.000Z");
    expect(quandoFoi({ tiradaEm: new Date(2027, 1, 6, 6, 5).toISOString(), semHorario: true })).toBe("Enviada sábado, 6 de fev, 06:05");
    expect(textoDaFoto({ legenda: "Pôr do sol", autor: { id: "u1", nome: "Bia", voce: false } })).toBe("Foto de Bia: Pôr do sol");
  });
});
