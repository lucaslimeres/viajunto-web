import { expect, test, type Page } from "@playwright/test";

// 2.1 no site com a API simulada (dados inventados): quem não tem conta, cofrinho, parceiros e a
// lista por planilha. Sem VITE_API_URL, pula.
const API = (process.env.VITE_API_URL ?? "").replace(/\/$/, "");

const ana = { id: "u-ana", nome: "Ana", papel: "organizador", principal: true, entrouEm: "2026-12-01T12:00:00Z", voce: true, bloqueado: false };
const beto = { id: "u-beto", nome: "Beto", papel: "membro", entrouEm: "2026-12-02T12:00:00Z", voce: false, bloqueado: false };

/** API em memória só com o que estas telas usam. */
async function simularApi(page: Page) {
  const pedidos: [string, unknown][] = [];
  let membros: Record<string, unknown>[] = [ana, beto];
  let dado = 0;
  let parceiros = [{ id: "u-beto", nome: "Beto", foto: null, fantasma: false, viagensJuntos: 2 }];
  const viagem = () => ({
    id: "v1",
    nome: "Carnaval 2027",
    destino: "Ilhabela, SP",
    dataIda: "2027-02-06",
    dataVolta: "2027-02-10",
    papel: "organizador",
    principal: true,
    plano: { plano: "galera", nome: "Passe Galera", origem: "passe", membros: membros.length, pessoas: 25 },
    convite: { codigo: "VJ7K2MPQ", link: "https://www.viajuntoapp.com.br/c/VJ7K2MPQ" },
    membros,
    destinos: [],
    pendencias: { destinos: false, acomodacao: false, locomocao: false },
    locomocao: { modo: "cada_um", meios: [] },
    semAcomodacao: true,
    carros: false,
  });
  const cofrinho = () => ({
    liberado: true,
    podeEditar: true,
    dado,
    usado: 0,
    devolvido: 0,
    disponivel: dado,
    aportes: [
      { pessoa: { id: "u-ana", nome: "Ana", saiu: false }, valor: dado, saiu: false },
      { pessoa: { id: "u-beto", nome: "Beto", saiu: false }, valor: 0, saiu: false },
    ],
    despesas: [],
    devolucoes: [],
  });
  const lista = { podeEditar: true, itens: [], faltam: 0, comprados: 0 };

  await page.route(`${API}/**`, async (rota) => {
    const req = rota.request();
    const caminho = new URL(req.url()).pathname;
    const chave = `${req.method()} ${caminho}`;
    const corpo = req.postData() ? JSON.parse(req.postData()!) : {};
    const json = (status: number, dados?: unknown) =>
      rota.fulfill({ status, contentType: "application/json", body: dados === undefined ? "" : JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
    if (req.method() === "OPTIONS") return rota.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });

    if (chave === "GET /eu") return json(200, { id: "u-ana", email: "ana@exemplo.com", nome: "Ana", notificacoes: true, pix: null });
    if (chave === "GET /notificacoes") return json(200, { naoLidas: 0, itens: [] });
    if (chave === "GET /viagens") return json(200, []);
    if (chave === "GET /lugares/paises") return json(200, []);
    if (chave === "GET /viagens/v1") return json(200, viagem());
    if (chave === "POST /viagens/v1/fantasmas") {
      pedidos.push(["fantasma", corpo]);
      membros = [...membros, { id: "f-caio", nome: corpo.nome, papel: "membro", entrouEm: "2026-12-03T12:00:00Z", voce: false, bloqueado: false, fantasma: true, email: corpo.email }];
      return json(201, viagem());
    }
    if (chave === "POST /viagens/v1/fantasmas/f-caio/juntar") {
      pedidos.push(["juntar", corpo]);
      membros = membros.filter((m) => m.id !== "f-caio");
      return json(200, viagem());
    }
    if (chave === "GET /viagens/v1/contas")
      return json(200, { total: 0, porPessoa: 0, pessoas: 2, saldo: 0, devo: [], recebo: 0, paraConfirmar: 0, despesas: [], cofrinho: dado ? { disponivel: dado, dado } : null });
    if (chave === "GET /viagens/v1/cofrinho") return json(200, cofrinho());
    if (chave === "PUT /viagens/v1/cofrinho") {
      pedidos.push(["cofrinho", corpo]);
      dado = corpo.aportes[0].valor;
      return json(200, cofrinho());
    }
    if (chave === "GET /viagens/v1/grupos") return json(200, []);
    if (chave === "GET /viagens/v1/categorias") return json(200, []);
    if (chave === "POST /viagens/v1/despesas/simular") return json(200, { partes: [] });
    if (chave === "POST /viagens/v1/despesas") {
      pedidos.push(["despesa", corpo]);
      return json(201, { id: "d1" });
    }
    if (chave === "GET /eu/parceiros") return json(200, parceiros);
    if (chave === "POST /eu/parceiros") {
      pedidos.push(["parceiro", corpo]);
      parceiros = [...parceiros, { id: "u-duda", nome: "Duda", foto: null, fantasma: false, viagensJuntos: 0 }];
      return json(201, parceiros.at(-1));
    }
    if (chave === "GET /viagens/v1/compras") return json(200, lista);
    if (chave === "GET /viagens/v1/compras/planilha")
      return json(200, {
        liberado: true,
        podeEnviar: true,
        maximoItens: 200,
        colunas: [
          { titulo: "Item", obrigatoria: true, maximo: 60, exemplo: "Carvão", ajuda: "O que comprar." },
          { titulo: "Quantidade", obrigatoria: false, maximo: 30, exemplo: "2 sacos", ajuda: "Opcional." },
          { titulo: "Responsável", obrigatoria: false, maximo: 40, exemplo: "Ana", ajuda: "Opcional." },
        ],
      });
    if (chave === "POST /viagens/v1/compras/importar") {
      pedidos.push(["planilha", corpo]);
      return json(201, { ...lista, importados: 2, faltam: 2 });
    }
    return json(404, { erro: "Não achei.", codigo: "nao_encontrado" });
  });
  await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
  return pedidos;
}

test.describe("2.1: quem não tem conta, cofrinho, parceiros e a lista por planilha (API simulada)", () => {
  test.skip(!API, "sem VITE_API_URL a área logada só avisa que abre em breve");

  test("põe quem não tem conta na viagem e depois junta à conta do Beto", async ({ page }) => {
    const pedidos = await simularApi(page);
    await page.goto("/viagens/v1");
    await page.getByRole("link", { name: "Pôr quem não tem conta" }).click();
    await page.getByRole("button", { name: "Pôr na viagem" }).click();
    await expect(page.getByText("Diga o nome da pessoa.")).toBeVisible();
    await page.getByLabel("Nome").fill("Caio");
    await page.getByRole("button", { name: "Pôr na viagem" }).click();
    await expect(page.getByText("Sem conta")).toBeVisible();
    expect(pedidos).toEqual([["fantasma", { nome: "Caio", email: null }]]);

    await page.getByRole("link", { name: "Caio: opções" }).click();
    await page.getByRole("link", { name: "Editar ou juntar a uma conta" }).click();
    await page.getByRole("button", { name: "Juntar a Beto" }).click();
    await page.getByRole("button", { name: "Juntar", exact: true }).click();
    await expect(page.getByText("Sem conta")).toHaveCount(0);
    expect(pedidos.at(-1)).toEqual(["juntar", { usuarioId: "u-beto" }]);
  });

  test("cofrinho: anota quanto a Ana deu e lança a despesa com uma parte dele", async ({ page }) => {
    const pedidos = await simularApi(page);
    await page.goto("/viagens/v1/contas");
    await page.getByRole("link", { name: /Cofrinho/ }).click();
    await page.getByLabel("Quanto Ana deu").fill("20000");
    await page.getByRole("button", { name: "Salvar quanto cada um deu" }).click();
    await expect(page.getByText("R$ 200", { exact: true })).toBeVisible();
    expect(pedidos).toEqual([["cofrinho", { aportes: [{ usuarioId: "u-ana", valor: 20000 }] }]]);

    await page.goto("/viagens/v1/despesa");
    await page.getByLabel("Valor (R$)").fill("9000");
    await page.getByLabel("Descrição").fill("Mercado");
    await page.getByRole("radio", { name: "Uma parte" }).check({ force: true });
    await page.getByLabel("Quanto saiu do cofrinho (R$)").fill("6000");
    await expect(page.getByText("O resto (R$ 30,00) fica com quem pagou.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Lançar despesa" }).click();
    await expect.poll(() => pedidos.at(-1)).toEqual(["despesa", expect.objectContaining({ valor: 9000, cofrinho: 6000 })]);
  });

  test("parceiros: acrescenta pelo e-mail e escolhe na viagem nova", async ({ page }) => {
    const pedidos = await simularApi(page);
    await page.goto("/parceiros");
    await expect(page.getByText("2 viagens juntos")).toBeVisible();
    await page.getByRole("button", { name: "Acrescentar parceiro" }).click();
    await page.getByLabel("E-mail").fill("Duda@Exemplo.com");
    await page.getByRole("button", { name: "Acrescentar", exact: true }).click();
    await expect(page.getByText("Acrescentado por você")).toBeVisible();
    expect(pedidos).toEqual([["parceiro", { email: "duda@exemplo.com" }]]);

    await page.goto("/viagens/nova");
    await page.getByText("Duda", { exact: true }).click();
    await expect(page.getByText("1 parceiro escolhido")).toBeVisible();
  });

  test("lista por planilha: mostra as colunas, recusa outro arquivo e sobe o .xlsx", async ({ page }) => {
    const pedidos = await simularApi(page);
    await page.goto("/viagens/v1/compras");
    await page.getByRole("link", { name: "Subir planilha" }).click();
    await expect(page.getByText("Coluna C: Responsável")).toBeAttached();

    await page.getByLabel("Planilha da lista").setInputFiles({ name: "lista.csv", mimeType: "text/csv", buffer: Buffer.from("Item;Quantidade") });
    await expect(page.getByText("Envie a planilha em Excel (.xlsx), no modelo da lista.")).toBeVisible();
    expect(pedidos).toEqual([]);

    await page.getByLabel("Planilha da lista").setInputFiles({ name: "Lista.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04]) });
    await expect(page.getByText("2 itens entraram na lista.", { exact: false })).toBeVisible();
    expect(pedidos).toEqual([["planilha", { arquivo: "UEsDBA==" }]]);
  });
});
