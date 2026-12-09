import { describe, expect, it } from "vitest";
import { bytesDoZip, crc32 } from "@/lib/zip";

describe("zip das fotos", () => {
  it("calcula o CRC-32 padrão", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("monta um .zip com os arquivos guardados como estão", () => {
    const dados = new Uint8Array([1, 2, 3, 4]);
    const zip = bytesDoZip([{ nome: "viajunto-praia-001.jpg", dados }, { nome: "b.jpg", dados }]);
    const v = new DataView(zip.buffer);
    expect(v.getUint32(0, true)).toBe(0x04034b50);
    expect(new TextDecoder().decode(zip.slice(30, 52))).toBe("viajunto-praia-001.jpg");
    expect([...zip.slice(52, 56)]).toEqual([1, 2, 3, 4]);
    // Fim do diretório central: 2 arquivos.
    const fim = zip.length - 22;
    expect(v.getUint32(fim, true)).toBe(0x06054b50);
    expect(v.getUint16(fim + 10, true)).toBe(2);
    expect(v.getUint32(fim + 16, true)).toBe(30 + 22 + 4 + 30 + 5 + 4);
  });
});
