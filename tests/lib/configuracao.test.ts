import { describe, expect, it } from "vitest";
import { ajudaQuartos, emLista, esquemaAcomodacao, esquemaQuarto, esquemaTrecho, faltando, temLink, temQuartos, temReserva, textoOcupacao, textoParcelas } from "@/lib/configuracao";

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

describe("quartos e parcelas (decisão 45)", () => {
  it("o hostel não tem quartos; o texto muda com quem cria", () => {
    expect(temQuartos("hostel")).toBe(false);
    expect(temQuartos("hotel")).toBe(true);
    expect(temQuartos("casa_conhecido")).toBe(true);
    expect(ajudaQuartos("todos", true)).toBe("Cada um cria o seu quarto e junta quem vai dormir junto.");
    expect(ajudaQuartos("organizador", false)).toBe("Escolha o quarto onde você vai dormir.");
  });

  it("ocupação, vagas e o texto das parcelas", () => {
    expect(textoOcupacao(2, 3)).toBe("2 de 3 pessoas");
    expect(textoOcupacao(1, null)).toBe("1 pessoa");
    expect(esquemaQuarto.safeParse({ nome: "", vagas: "" }).success).toBe(true);
    expect(esquemaQuarto.safeParse({ nome: "Suíte", vagas: "0" }).error?.issues[0]?.message).toBe("Use um número de 1 a 20, ou deixe em branco.");
    expect(textoParcelas([{ valor: 30000 }, { valor: 30000 }])).toBe("2x de R$ 300,00");
    expect(textoParcelas([{ valor: 33334 }, { valor: 33333 }, { valor: 33333 }])).toBe("3 parcelas de R$ 333,33 a R$ 333,34");
  });
});
