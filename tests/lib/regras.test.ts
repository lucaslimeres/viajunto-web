import { describe, expect, it } from "vitest";
import { descreverPix, digitosParaValor, formaDivisao, paraCentavos, reais, reaisCurto } from "@/lib/dinheiro";
import { extrairCodigo, formatarCodigo, mensagemConvite } from "@/lib/convite";
import { contagem, periodo } from "@/lib/datas";
import { esquemaViagem } from "@/lib/esquemas";

describe("convite", () => {
  it("aceita o código solto, com hífen, minúsculo ou dentro do link", () => {
    expect(extrairCodigo("vj7k-2mpq")).toBe("VJ7K2MPQ");
    expect(extrairCodigo(" VJ7K 2MPQ ")).toBe("VJ7K2MPQ");
    expect(extrairCodigo("https://www.viajunto.com.br/c/VJ7K2MPQ")).toBe("VJ7K2MPQ");
    expect(extrairCodigo("VJ7K")).toBeNull();
  });

  it("formata para ler e monta a mensagem do WhatsApp", () => {
    expect(formatarCodigo("VJ7K2MPQ")).toBe("VJ7K-2MPQ");
    expect(mensagemConvite("Carnaval", "https://x/c/VJ7K2MPQ", "VJ7K2MPQ")).toContain("VJ7K-2MPQ");
  });
});

describe("datas", () => {
  it("escreve o período sem repetir mês e ano", () => {
    expect(periodo("2027-02-06", "2027-02-10")).toBe("6 a 10 de fev");
    expect(periodo("2026-12-29", "2027-01-03")).toBe("29 de dez de 2026 a 3 de jan de 2027");
  });

  it("conta os dias até a ida", () => {
    const hoje = new Date(2026, 11, 3);
    expect(contagem("2027-02-06", "2027-02-10", hoje)).toBe("Faltam 65 dias");
    expect(contagem("2026-12-04", "2026-12-05", hoje)).toBe("É amanhã!");
    expect(contagem("2026-12-01", "2026-12-05", hoje)).toBe("Acontecendo agora");
  });
});

describe("formulário da viagem", () => {
  it("a volta não pode ser antes da ida", () => {
    const r = esquemaViagem.safeParse({ nome: "A", destino: "B", dataIda: "2027-01-03", dataVolta: "2026-12-29" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["dataVolta"]);
  });
});

describe("dinheiro (1.3)", () => {
  it("formata em reais e o campo de valor, igual ao app", () => {
    expect(reais(128450)).toBe("R$ 1.284,50");
    expect(reaisCurto(1843000)).toBe("R$ 18.430");
    expect(digitosParaValor("8450")).toBe("84,50");
    expect(paraCentavos("84,5")).toBe(8450);
    expect(formaDivisao({ divisao: "participantes", grupo: "Quem bebe", participantes: 14 })).toBe("só quem bebe (14)");
    expect(descreverPix({ tipo: "cpf", chave: "52998224725" })).toBe("CPF terminado em 4725");
  });
});
