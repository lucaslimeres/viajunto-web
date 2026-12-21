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

test.describe("ajustes da 2.1: totais, botões das Contas e fotos da acomodação (API simulada)", () => {
  test.skip(!API, "sem VITE_API_URL a área logada só avisa que abre em breve");

  /** Só o que estas telas usam, por cima da API simulada acima. */
  async function simularFotos(page: Page) {
    const pedidos: [string, unknown][] = [];
    const envios: string[] = [];
    let fotos: Record<string, unknown>[] = [];
    let n = 0;
    const info = { checkIn: { data: null, hora: null, nota: null }, checkOut: { data: null, hora: null, nota: null }, wifi: { rede: null, senha: null }, regras: [], destaques: [], contatos: [] };
    const estado = () => ({
      semAcomodacao: false,
      podeEditar: true,
      acomodacoes: [{ id: "a1", tipo: "casa_alugada", nome: "Casa da Praia", endereco: "Rua das Flores, 20", complemento: null, lugarId: "casa", lat: null, lng: null, mapa: "https://maps.exemplo", link: null, reservas: null, aluguel: null, fotos, ...info }],
    });
    // Uma imagem de 1 px, para a miniatura e a grande.
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
    await page.route("https://arquivos.teste/**", async (rota) => {
      const req = rota.request();
      if (req.method() === "OPTIONS") return rota.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
      if (req.method() === "PUT") envios.push(new URL(req.url()).pathname);
      return rota.fulfill({ status: 200, body: req.method() === "GET" ? png : "", contentType: "image/png", headers: { "access-control-allow-origin": "*" } });
    });
    await page.route(`${API}/viagens/v1/acomodacoes**`, async (rota) => {
      const req = rota.request();
      const caminho = new URL(req.url()).pathname;
      const json = (status: number, dados: unknown) => rota.fulfill({ status, contentType: "application/json", body: JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      if (req.method() === "OPTIONS") return rota.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
      const corpo = req.postData() ? JSON.parse(req.postData()!) : {};
      if (req.method() === "GET" && caminho === "/viagens/v1/acomodacoes") return json(200, estado());
      if (req.method() === "POST" && caminho === "/viagens/v1/acomodacoes/a1/fotos") {
        pedidos.push(["começar", corpo]);
        n += 1;
        fotos.push({ id: `p${n}`, url: `https://arquivos.teste/p${n}-mini.jpg`, urlGrande: `https://arquivos.teste/p${n}.jpg`, largura: 1, altura: 1, titulo: corpo.titulo, criadoEm: "2026-12-14T10:00:00Z", pronta: false });
        return json(201, { id: `p${n}`, envio: { foto: `https://arquivos.teste/enviar/p${n}.jpg`, miniatura: `https://arquivos.teste/enviar/p${n}-mini.jpg`, tipo: "image/jpeg", tamanhoMaximo: { foto: 1, miniatura: 1 } } });
      }
      const pronta = caminho.match(/fotos\/(p\d)\/pronta$/);
      if (pronta) return json(200, estado());
      const uma = caminho.match(/fotos\/(p\d)$/);
      if (uma && req.method() === "PATCH") {
        pedidos.push(["título", corpo]);
        fotos = fotos.map((f) => (f.id === uma[1] ? { ...f, titulo: corpo.titulo } : f));
        return json(200, estado());
      }
      if (uma && req.method() === "DELETE") {
        pedidos.push(["apagar", uma[1]]);
        fotos = fotos.filter((f) => f.id !== uma[1]);
        return json(200, estado());
      }
      return json(404, { erro: "Não achei.", codigo: "nao_encontrado" });
    });
    return { pedidos, envios };
  }

  test("a viagem mostra o total gasto e o cofrinho, e as Contas separam os botões dos atalhos", async ({ page }) => {
    await simularApi(page);
    await page.goto("/viagens/v1");
    await expect(page.getByRole("link", { name: "Gastos: R$ 0,00 no total" })).toBeVisible();
    await expect(page.getByText("Ainda vazio")).toBeVisible();
    await page.getByRole("link", { name: "Gastos: R$ 0,00 no total" }).click();
    const nova = page.getByRole("link", { name: "Nova despesa" });
    const cofrinho = page.getByRole("link", { name: /Cofrinho/ });
    await expect(nova).toBeVisible();
    // Os botões ficam numa linha e os cartões do cofrinho e dos grupos na de baixo.
    const [b1, b2] = [await nova.boundingBox(), await cofrinho.boundingBox()];
    expect(b2!.y).toBeGreaterThan(b1!.y + b1!.height - 1);
  });

  test("quem organiza escolhe duas fotos, vê as duas com o título opcional e só então envia", async ({ page }) => {
    await simularApi(page);
    const { pedidos, envios } = await simularFotos(page);
    await page.goto("/viagens/v1/acomodacao");
    await page.getByRole("link", { name: "Pôr fotos do lugar" }).click();
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
    await page.locator('input[type="file"]').setInputFiles([
      { name: "quarto.png", mimeType: "image/png", buffer: png },
      { name: "varanda.png", mimeType: "image/png", buffer: png },
    ]);
    await expect(page.getByRole("img", { name: "Foto 1 escolhida" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Foto 2 escolhida" })).toBeVisible();
    expect(pedidos).toEqual([]);
    await page.getByLabel("Título da foto 1 (opcional)").fill("x".repeat(61));
    await expect(page.getByText("O título pode ter até 60 letras.")).toBeVisible();
    await page.getByLabel("Título da foto 1 (opcional)").fill(" Quarto do casal ");
    await page.getByRole("button", { name: "Enviar 2 fotos" }).click();

    await expect(page.getByRole("button", { name: "Abrir Quarto do casal" })).toBeVisible();
    expect(pedidos).toEqual([
      ["começar", { largura: 1, altura: 1, titulo: "Quarto do casal" }],
      ["começar", { largura: 1, altura: 1, titulo: null }],
    ]);
    expect(envios).toEqual(["/enviar/p1.jpg", "/enviar/p1-mini.jpg", "/enviar/p2.jpg", "/enviar/p2-mini.jpg"]);

    // Decisão 45: a foto abre no visualizador, que passa para a próxima pelos botões e pelas setas.
    await page.getByRole("button", { name: "Abrir Quarto do casal" }).click();
    const visualizador = page.getByRole("dialog", { name: "Foto 1 de 2" });
    await expect(visualizador.getByText("Quarto do casal")).toBeVisible();
    await visualizador.getByRole("button", { name: "Próxima foto" }).click();
    await expect(page.getByRole("dialog", { name: "Foto 2 de 2" })).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("dialog", { name: "Foto 1 de 2" })).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await page.getByRole("dialog").getByRole("link", { name: "Editar o título ou apagar a foto" }).click();
    await page.getByLabel("Título (opcional)").fill("Vista da varanda");
    await page.getByRole("button", { name: "Salvar título" }).click();
    await expect(page.getByRole("heading", { name: "Vista da varanda" })).toBeVisible();
    await page.getByRole("button", { name: "Apagar a foto" }).click();
    await page.getByRole("button", { name: "Apagar", exact: true }).click();
    await expect(page.getByRole("button", { name: "Abrir Quarto do casal" })).toBeVisible();
    expect(pedidos.slice(2)).toEqual([["título", { titulo: "Vista da varanda" }], ["apagar", "p2"]]);
  });
});

test.describe("decisão 41: observações na lista e acertos feitos (API simulada)", () => {
  test.skip(!API, "sem VITE_API_URL a área logada só avisa que abre em breve");

  /** Por cima da API simulada acima: a lista com observação e as contas com os acertos. */
  async function simular41(page: Page) {
    const pedidos = await simularApi(page);
    const itens: Record<string, unknown>[] = [];
    const ana41 = { id: "u-ana", nome: "Ana", saiu: false };
    const beto41 = { id: "u-beto", nome: "Beto", saiu: false };
    let acertos = [
      { id: "p1", de: beto41, para: ana41, valor: 5000, confirmadoEm: "2026-12-04T18:40:00Z", podeReverter: true },
      { id: "p2", de: ana41, para: beto41, valor: 1200, confirmadoEm: "2026-12-03T18:40:00Z", podeReverter: false },
    ];
    const lista = () => ({ podeEditar: true, itens, faltam: itens.length, comprados: 0 });
    await page.route(new RegExp(`${API.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/viagens/v1/(compras|contas|pagamentos/.*)$`), async (rota) => {
      const req = rota.request();
      const caminho = new URL(req.url()).pathname;
      const json = (status: number, dados?: unknown) =>
        rota.fulfill({ status, contentType: "application/json", body: dados === undefined ? "" : JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      if (req.method() === "OPTIONS") return rota.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
      const corpo = req.postData() ? JSON.parse(req.postData()!) : {};
      if (req.method() === "GET" && caminho === "/viagens/v1/compras") return json(200, lista());
      if (req.method() === "POST" && caminho === "/viagens/v1/compras") {
        pedidos.push(["item", corpo]);
        itens.push({ id: "i1", nome: corpo.nome, quantidade: corpo.quantidade, responsavel: null, comprado: false, compradoPor: null, criadoEm: "2026-12-14T10:00:00Z", observacao: corpo.observacao });
        return json(201, lista());
      }
      if (req.method() === "GET" && caminho === "/viagens/v1/contas")
        return json(200, { total: 10000, porPessoa: 5000, pessoas: 2, saldo: 0, devo: [], recebo: 0, paraConfirmar: 0, despesas: [], cofrinho: null, acertos });
      if (req.method() === "POST" && caminho === "/viagens/v1/pagamentos/p1/reverter") {
        pedidos.push(["reverter", "p1"]);
        acertos = acertos.filter((a) => a.id !== "p1");
        return json(204);
      }
      return json(404, { erro: "Não achei.", codigo: "nao_encontrado" });
    });
    return pedidos;
  }

  test("o item ganha observação e aparece na lista", async ({ page }) => {
    const pedidos = await simular41(page);
    await page.goto("/viagens/v1/item");
    await page.getByLabel("O que comprar").fill("Gelo");
    await page.getByLabel("Observações (opcional)").fill(" Do saco grande ");
    await page.getByRole("button", { name: "Adicionar à lista" }).click();
    await expect(page.getByText("Do saco grande")).toBeVisible();
    expect(pedidos).toEqual([["item", { nome: "Gelo", quantidade: null, responsavelId: null, observacao: "Do saco grande" }]]);
  });

  test("mostra os acertos feitos e desfaz o que a API libera", async ({ page }) => {
    const pedidos = await simular41(page);
    await page.goto("/viagens/v1/contas");
    await expect(page.getByRole("heading", { name: "Acertos feitos (2)" })).toBeVisible();
    await expect(page.getByText("Beto pagou você")).toBeVisible();
    await expect(page.getByText("Você pagou Beto")).toBeVisible();
    await expect(page.getByRole("button", { name: /Desfazer o acerto de R\$ 12,00/ })).toHaveCount(0);
    await page.getByRole("button", { name: "Desfazer o acerto de R$ 50,00 de Beto para você" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Desfazer" }).click();
    await expect(page.getByRole("heading", { name: "Acertos feitos (1)" })).toBeVisible();
    expect(pedidos).toEqual([["reverter", "p1"]]);
  });
});

test.describe("decisão 45: quartos da acomodação (API simulada)", () => {
  test.skip(!API, "sem VITE_API_URL a área logada só avisa que abre em breve");

  test("na casa alugada, quem organiza cria o quarto, põe a galera e entra nele", async ({ page }) => {
    await simularApi(page);
    const pedidos: [string, unknown][] = [];
    type Q = { id: string; nome: string; vagas: number | null; gente: string[] };
    let quartos: Q[] = [];
    const pessoa = (id: string) => ({ usuarioId: id, nome: id === "u-ana" ? "Ana" : "Beto", voce: id === "u-ana" });
    const info = { checkIn: { data: null, hora: null, nota: null }, checkOut: { data: null, hora: null, nota: null }, wifi: { rede: null, senha: null }, regras: [], destaques: [], contatos: [] };
    const estado = () => ({
      semAcomodacao: false,
      podeEditar: true,
      acomodacoes: [
        {
          id: "a1", tipo: "casa_alugada", nome: "Casa da Praia", endereco: "Rua das Flores, 20", complemento: null, lugarId: "casa", lat: null, lng: null, mapa: "https://maps.exemplo", link: null, reservas: null, aluguel: null, fotos: [], ...info,
          quartos: {
            quemCria: "organizador",
            podeCriar: true,
            lista: quartos.map((q) => ({ id: q.id, nome: q.nome, vagas: q.vagas, pessoas: q.gente.map(pessoa), euEstou: q.gente.includes("u-ana"), cheio: q.vagas !== null && q.gente.length >= q.vagas, podeEditar: true })),
            semQuarto: ["u-ana", "u-beto"].filter((u) => !quartos.some((q) => q.gente.includes(u))).map(pessoa),
          },
        },
      ],
    });
    await page.route(`${API}/viagens/v1/acomodacoes**`, async (rota) => {
      const req = rota.request();
      const caminho = new URL(req.url()).pathname;
      const json = (status: number, dados: unknown) => rota.fulfill({ status, contentType: "application/json", body: JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      if (req.method() === "OPTIONS") return rota.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
      const corpo = req.postData() ? JSON.parse(req.postData()!) : {};
      if (req.method() === "GET" && caminho === "/viagens/v1/acomodacoes") return json(200, estado());
      if (req.method() === "POST" && caminho === "/viagens/v1/acomodacoes/a1/quartos") {
        pedidos.push(["criar", corpo]);
        quartos.push({ id: "q1", nome: corpo.nome ?? "Quarto 1", vagas: corpo.vagas, gente: corpo.pessoas ?? [] });
        return json(201, estado());
      }
      if (req.method() === "PUT" && caminho === "/viagens/v1/acomodacoes/a1/quartos/q1/eu") {
        pedidos.push(["eu", corpo]);
        quartos = quartos.map((q) => ({ ...q, gente: corpo.dentro ? [...q.gente, "u-ana"] : q.gente.filter((u) => u !== "u-ana") }));
        return json(200, estado());
      }
      return json(404, { erro: "Não achei.", codigo: "nao_encontrado" });
    });

    await page.goto("/viagens/v1/acomodacao");
    const secao = page.getByRole("region", { name: "Quartos" });
    await expect(secao.getByText("Crie os quartos da casa. Cada um escolhe onde vai dormir.")).toBeVisible();
    await secao.getByRole("link", { name: "Criar um quarto" }).click();
    await expect(page.getByRole("heading", { name: "Novo quarto" })).toBeVisible();
    await page.getByLabel("Nome do quarto (opcional)").fill("Suíte do casal");
    await page.getByLabel("Quantas pessoas cabem (opcional)").fill("30");
    await page.getByRole("button", { name: "Criar quarto" }).click();
    await expect(page.getByText("Use um número de 1 a 20, ou deixe em branco.")).toBeVisible();
    await page.getByLabel("Quantas pessoas cabem (opcional)").fill("2");
    await page.getByText("Beto", { exact: true }).click();
    await expect(page.getByRole("checkbox", { name: "Beto" })).toBeChecked();
    await page.getByRole("button", { name: "Criar quarto" }).click();

    await expect(secao.getByText("Suíte do casal")).toBeVisible();
    await expect(secao.getByText("Sem quarto: você")).toBeVisible();
    await secao.getByRole("button", { name: "Vou dormir aqui" }).click();
    await expect(secao.getByRole("button", { name: "Sair desse quarto" })).toBeVisible();
    await expect(secao.getByText("Ana (você)")).toBeVisible();
    expect(pedidos).toEqual([
      ["criar", { nome: "Suíte do casal", vagas: 2, pessoas: ["u-beto"] }],
      ["eu", { dentro: true }],
    ]);
  });
});
