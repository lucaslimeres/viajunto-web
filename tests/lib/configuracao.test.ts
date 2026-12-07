import { describe, expect, it } from "vitest";
import { emLista, esquemaAcomodacao, esquemaTrecho, faltando, temLink, temReserva } from "@/lib/configuracao";

describe("configuração da viagem (2.1)", () => {
  it("diz o que falta, em português", () => {
    expect(faltando({ destinos: true, acomodacao: true, locomocao: false })).toEqual(["destinos", "acomodação"]);
    expect(faltando(undefined)).toEqual([]);
    expect(emLista(["destinos", "acomodação", "locomoção"])).toBe("destinos, acomodação e locomoção");
    expect(emLista(["locomoção"])).toBe("locomoção");
  });

  it("reserva e link dependem do tipo", () => {
    expect(temReserva("pousada")).toBe(true);
    expect(temReserva("casa_alugada")).toBe(false);
    expect(temLink("casa_alugada")).toBe(true);
    expect(temLink("casa_conhecido")).toBe(false);
  });

  it("valida a acomodação e o trecho como a API", () => {
    expect(esquemaAcomodacao.safeParse({ nome: "", complemento: "", link: "" }).error?.issues[0]?.message).toBe("Dê um nome para o lugar.");
    expect(esquemaAcomodacao.safeParse({ nome: "Pousada", complemento: "", link: "booking" }).error?.issues[0]?.message).toBe("Cole um link que comece com https://.");
    const base = { descricao: "", saidaData: "2027-04-18", saidaHora: "08:00", chegadaData: "", chegadaHora: "", link: "" };
    expect(esquemaTrecho.safeParse(base).success).toBe(true);
    expect(esquemaTrecho.safeParse({ ...base, chegadaData: "2027-04-18" }).error?.issues[0]?.message).toBe("Na chegada, informe o dia e o horário (ou deixe os dois em branco).");
    expect(esquemaTrecho.safeParse({ ...base, chegadaData: "2027-04-18", chegadaHora: "07:00" }).error?.issues[0]?.message).toBe("A chegada precisa ser depois da saída.");
  });
});
