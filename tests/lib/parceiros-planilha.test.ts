import { describe, expect, it } from "vitest";
import { esquemaFantasma, esquemaParceiro } from "@/lib/esquemas";
import { filtrarParceiros, textoParceiro } from "@/lib/parceiros";
import { conferirArquivo, paraBase64 } from "@/lib/planilha";

describe("2.1: parceiros de viagem, quem não tem conta e a planilha da lista", () => {
  it("diz quantas viagens juntos e o e-mail de quem não tem conta", () => {
    expect(textoParceiro({ viagensJuntos: 0, fantasma: false })).toBe("Acrescentado por você");
    expect(textoParceiro({ viagensJuntos: 1, fantasma: false })).toBe("1 viagem juntos");
    expect(textoParceiro({ viagensJuntos: 3, fantasma: true, email: "caio@exemplo.com" })).toBe("3 viagens juntos · caio@exemplo.com");
  });

  it("busca o parceiro pelo nome, sem acento", () => {
    const lista = [{ nome: "João" }, { nome: "Bia" }];
    expect(filtrarParceiros(lista, "joao")).toEqual([{ nome: "João" }]);
    expect(filtrarParceiros(lista, " ")).toEqual(lista);
  });

  it("quem não tem conta: nome obrigatório e e-mail opcional, mas certo", () => {
    expect(esquemaFantasma.safeParse({ nome: " Caio ", email: "" }).data).toEqual({ nome: "Caio", email: "" });
    expect(esquemaFantasma.safeParse({ nome: "Caio", email: "caio@" }).success).toBe(false);
    expect(esquemaParceiro.safeParse({ nome: "", email: "" }).success).toBe(false);
    expect(esquemaParceiro.safeParse({ nome: "", email: " Duda@Exemplo.com " }).data).toEqual({ nome: "", email: "duda@exemplo.com" });
  });

  it("só aceita .xlsx de até 1 MB e manda em base64", async () => {
    expect(conferirArquivo("lista.xlsx", 2000)).toBeNull();
    expect(conferirArquivo("lista.csv", 2000)).toBe("Envie a planilha em Excel (.xlsx), no modelo da lista.");
    expect(conferirArquivo("lista.xls", 2000)).toBe("Envie a planilha em Excel (.xlsx), no modelo da lista.");
    expect(conferirArquivo("lista.xlsx", 2 * 1024 * 1024)).toBe("A planilha pode ter até 1 MB.");
    expect(conferirArquivo("lista.xlsx", 0)).toBe("Essa planilha está vazia.");
    expect(await paraBase64({ arrayBuffer: async () => new Uint8Array([0x50, 0x4b, 0x03, 0x04]).buffer } as Blob)).toBe("UEsDBA==");
  });
});
