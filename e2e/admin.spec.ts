import { expect, test, type Page } from "@playwright/test";

// Painel administrativo com a API simulada (dados inventados). Só roda com VITE_API_URL.
const API = (process.env.VITE_API_URL ?? "").replace(/\/$/, "");

const serie = Array.from({ length: 30 }, (_, i) => ({ dia: new Date(Date.UTC(2026, 10, 8 + i)).toISOString().slice(0, 10), usuarios: (i * 7) % 11, viagens: (i * 5) % 4 }));

async function simular(page: Page, admin: boolean) {
  const eu = { id: "u-chefe", email: "chefe@exemplo.com", nome: "Chefe", admin };
  let passe: "viagem" | "galera" | null = null;
  let cortesia: unknown = null;
  const admins = [
    { id: "u-chefe", nome: "Chefe", email: "chefe@exemplo.com", fixo: true, criadoEm: null, criadoPor: null },
    { id: "u-bia", nome: "Bia", email: "bia@exemplo.com", fixo: false, criadoEm: "2026-12-01T12:00:00Z", criadoPor: "Chefe" },
  ];
  const viagem = () => ({
    id: "v1",
    nome: "Carnaval 2027",
    destino: "Ilhabela, SP",
    dataIda: "2027-02-06",
    dataVolta: "2027-02-10",
    criadoEm: "2026-12-01T12:00:00Z",
    ativa: true,
    plano: passe ? { plano: passe, nome: passe === "galera" ? "Passe Galera" : "Passe Viagem", origem: "passe", membros: passe === "galera" ? 30 : 12 } : { plano: "gratuito", nome: "Gratuito", origem: "gratuito", membros: 5 },
    esperandoPasse: false,
    membros: [{ id: "u-ana", nome: "Ana", email: "ana@exemplo.com", papel: "organizador", entrouEm: "2026-12-01T12:00:00Z" }],
    uso: { despesas: 4, fotos: 12, desafios: 1, notas: 0 },
    compras: passe ? [{ id: "c9", passe, nome: "Passe Galera", valor: 0, metodo: "cortesia", situacao: "paga", observacao: "Parceria", criadoEm: "2026-12-07T12:00:00Z", pagaEm: "2026-12-07T12:00:00Z", comprador: { nome: "Chefe", email: "chefe@exemplo.com" } }] : [],
    cortesias: passe ? [] : ["viagem", "galera"],
  });
  const opcao = (id: string, nome: string, tipo: "gratuita" | "paga", configurada = true) => ({ id, nome, tipo, descricao: `Sobre ${nome}.`, ativa: true, prioridade: 1, configurada });
  const integracoes = [
    { servico: "lugares", nome: "Busca de lugares", atualizadoEm: null as string | null, atualizadoPor: null as string | null, opcoes: [opcao("osm", "OpenStreetMap (Photon)", "gratuita"), { ...opcao("google", "Google Places", "paga", false), prioridade: 2 }] },
    { servico: "notas", nome: "Leitura da nota fiscal", atualizadoEm: null, atualizadoPor: null, opcoes: [opcao("pagina", "Página da Sefaz", "gratuita"), { ...opcao("infosimples", "Infosimples", "paga"), prioridade: 2 }] },
  ];
  const salvas: unknown[] = [];
  const decisoes: unknown[] = [];
  const cancelamentosDaEquipe: unknown[] = [];
  const compraBase = { valor: 4990, situacao: "paga", observacao: null, viagem: { id: "v1", nome: "Carnaval 2027" }, podeCancelar: true, cancelamento: null as unknown };
  const comprasDoMes = (mes: string) => [
    { ...compraBase, id: "c1", passe: "galera", nome: "Passe Galera", metodo: "pix", loja: null, criadoEm: `${mes}-05T12:00:00Z`, pagaEm: `${mes}-05T12:05:00Z`, comprador: { nome: "Ana", email: "ana@exemplo.com" } },
    { ...compraBase, id: "c3", passe: "viagem", nome: "Passe Viagem", valor: 2990, metodo: "loja", loja: "apple", viagem: { id: "v2", nome: "Réveillon" }, criadoEm: `${mes}-04T12:00:00Z`, pagaEm: `${mes}-04T12:00:00Z`, comprador: { nome: "Caio", email: "caio@exemplo.com" } },
  ];
  const compras = comprasDoMes("2026-12");
  const assinaturaBase = { valor: 2490, plano: "mensal", nome: "Assinatura mensal", situacao: "ativa", vigente: true, criadoEm: "2026-12-02T12:00:00Z", valeAte: "2027-01-02T12:00:00Z", canceladaEm: null, aviso: null as string | null, cancelamento: null as unknown };
  const listaDeAssinaturas = [
    { ...assinaturaBase, id: "a1", origem: "pagarme", assinante: { nome: "Dani", email: "dani@exemplo.com" }, podeCancelar: { renovacao: true, agora: true } },
    { ...assinaturaBase, id: "a2", origem: "apple", assinante: { nome: "Edu", email: "edu@exemplo.com" }, podeCancelar: { renovacao: false, agora: false }, aviso: "Assinatura pela App Store: só quem assina cancela." },
  ];
  const pedidoBase = {
    motivo: "A viagem foi cancelada",
    pedidoEm: "2026-12-08T12:00:00Z",
    decididoEm: null as string | null,
    decididoPor: null as string | null,
    resposta: null as string | null,
    estorno: null as string | null,
    erro: null as string | null,
  };
  const cancelamentos = [
    { ...pedidoBase, id: "x1", situacao: "pedido", pessoa: { id: "u-ana", nome: "Ana", email: "ana@exemplo.com" }, compra: { id: "c1", nome: "Passe Viagem", valor: 2990, formaDePagar: "Cartão final 4242", pagaEm: "2026-12-07T12:00:00Z", situacao: "paga", viagem: { id: "v1", nome: "Carnaval 2027" } } },
    { ...pedidoBase, id: "x2", situacao: "pedido", motivo: null, pessoa: { id: "u-bia", nome: "Bia", email: "bia@exemplo.com" }, compra: { id: "c2", nome: "Passe Galera", valor: 4990, formaDePagar: "Pix", pagaEm: "2026-12-06T12:00:00Z", situacao: "paga", viagem: null } },
  ];
  await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
  await page.route(`${API}/**`, async (rota) => {
    const req = rota.request();
    const url = new URL(req.url());
    const chave = `${req.method()} ${url.pathname}`;
    const json = (status: number, dados?: unknown) => rota.fulfill({ status, contentType: "application/json", body: dados === undefined ? "" : JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
    if (req.method() === "OPTIONS") return rota.fallback();
    if (chave === "GET /eu") return json(200, eu);
    if (!admin && url.pathname.startsWith("/admin")) return json(403, { erro: "Essa área é só da equipe do Viajunto.", codigo: "sem_permissao" });
    if (chave === "GET /admin/painel")
      return json(200, {
        usuarios: { total: 1234, novos7: 40, novos30: 180 },
        viagens: { total: 300, ativas: 120, ativasComPasse: { viagem: 10, galera: 6 }, mediaDePessoas: 5.4 },
        uso: { despesas: 5000, fotos: 9000, desafios: 400, notas: 80 },
        receita: { mes: "2026-12", valor: 79840, vendas: 16, mesAnterior: 49900 },
        assinaturas: { mensal: 3, anual: 2, total: 5, mrr: 9468 },
        serie,
      });
    if (chave === "GET /admin/financeiro") {
      const mes = url.searchParams.get("mes") ?? "2026-12";
      const s = (q: number, v: number) => ({ quantidade: q, valor: v });
      return json(200, {
        mes,
        passes: { total: s(2, 7980), porPasse: { viagem: s(1, 2990), galera: s(1, 4990) }, porMetodo: { pix: s(1, 4990), cartao: s(1, 2990), loja: s(0, 0) }, cortesias: 1 },
        assinaturas: { mensal: 3, anual: 2, total: 5, mrr: 9468, novas: 1, canceladas: 0 },
        compras: mes === "2026-12" ? compras : comprasDoMes(mes),
        listaDeAssinaturas: mes === "2026-12" ? listaDeAssinaturas : [],
      });
    }
    if (chave === "GET /admin/viagens") {
      const busca = url.searchParams.get("busca") ?? "";
      const v = viagem();
      const itens = !busca || "carnaval ilhabela ana@exemplo.com".includes(busca.toLowerCase()) ? [{ ...v, membros: 1, organizador: { id: "u-ana", nome: "Ana", email: "ana@exemplo.com" } }] : [];
      return json(200, { itens, total: itens.length, pagina: 1, porPagina: 20 });
    }
    if (chave === "GET /admin/viagens/v1") return json(200, viagem());
    if (chave === "POST /admin/viagens/v1/cortesia") {
      cortesia = JSON.parse(req.postData() ?? "{}");
      passe = "galera";
      return json(201, viagem());
    }
    if (chave === "GET /admin/integracoes") return json(200, { integracoes });
    if (chave === "PUT /admin/integracoes/lugares") {
      const { opcoes } = JSON.parse(req.postData() ?? "{}") as { opcoes: { id: string; ativa: boolean }[] };
      salvas.push(opcoes);
      const atual = integracoes[0]!;
      atual.opcoes = opcoes.map((o, i) => ({ ...atual.opcoes.find((x) => x.id === o.id)!, ativa: o.ativa, prioridade: i + 1 }));
      Object.assign(atual, { atualizadoEm: "2026-12-07T15:00:00Z", atualizadoPor: "Chefe" });
      return json(200, atual);
    }
    if (chave === "GET /admin/cancelamentos") {
      const pend = cancelamentos.filter((x) => x.situacao === "pedido");
      return json(200, { pendentes: pend.length, cancelamentos: url.searchParams.get("situacao") === "todos" ? cancelamentos : pend });
    }
    const decisao = /^POST \/admin\/cancelamentos\/(x\d)\/(aprovar|recusar)$/.exec(chave);
    if (decisao) {
      const x = cancelamentos.find((c) => c.id === decisao[1])!;
      const corpo = JSON.parse(req.postData() ?? "{}");
      decisoes.push({ id: x.id, acao: decisao[2], ...corpo });
      Object.assign(x, { decididoEm: "2026-12-08T15:00:00Z", decididoPor: "Chefe" }, decisao[2] === "aprovar" ? { situacao: "aprovado", estorno: "estornado" } : { situacao: "recusado", resposta: corpo.resposta });
      return json(200, x);
    }
    const cancelar = /^POST \/admin\/compras\/(c\d)\/cancelar$/.exec(chave);
    if (cancelar) {
      const c = compras.find((x) => x.id === cancelar[1])!;
      const { motivo } = JSON.parse(req.postData() ?? "{}");
      cancelamentosDaEquipe.push({ id: c.id, motivo });
      const estorno = c.loja === "apple" ? "na_loja" : "estornado";
      Object.assign(c, { situacao: "estornada", podeCancelar: false, cancelamento: { estorno, pelaEquipe: true, motivo } });
      return json(200, { id: "x9", situacao: "aprovado", estorno, pelaEquipe: true, resposta: motivo });
    }
    const cancelarAss = /^POST \/admin\/assinaturas\/(a\d)\/cancelar$/.exec(chave);
    if (cancelarAss) {
      const a = listaDeAssinaturas.find((x) => x.id === cancelarAss[1])!;
      const { motivo, quando } = JSON.parse(req.postData() ?? "{}");
      cancelamentosDaEquipe.push({ id: a.id, motivo, quando });
      Object.assign(
        a,
        quando === "agora"
          ? { situacao: "cancelada", vigente: false, podeCancelar: { renovacao: false, agora: false }, cancelamento: { pelaEquipe: true, motivo, estorno: "estornado" } }
          : { situacao: "cancelada", podeCancelar: { renovacao: false, agora: true }, cancelamento: { pelaEquipe: true, motivo, estorno: null } },
      );
      return json(200, a);
    }
    if (chave === "GET /admin/administradores") return json(200, { administradores: admins });
    if (chave === "POST /admin/administradores") {
      const { email } = JSON.parse(req.postData() ?? "{}");
      if (email === "ninguem@exemplo.com") return json(404, { erro: "Essa pessoa ainda não tem conta. Peça para ela entrar no Viajunto uma vez e tente de novo.", codigo: "usuario_nao_encontrado" });
      admins.push({ id: "u-caio", nome: "Caio", email, fixo: false, criadoEm: "2026-12-07T12:00:00Z", criadoPor: "Chefe" });
      return json(201, { id: "u-caio", nome: "Caio", email });
    }
    if (chave === "DELETE /admin/administradores/u-bia") {
      admins.splice(admins.findIndex((a) => a.id === "u-bia"), 1);
      return json(204);
    }
    return rota.fallback();
  });
  return { cortesia: () => cortesia, salvas, decisoes, cancelamentosDaEquipe };
}

test.describe("painel administrativo (API simulada)", () => {
  test.skip(!API, "o painel precisa da API simulada");

  test("quem não é da equipe não entra", async ({ page }) => {
    await simular(page, false);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Área da equipe" })).toBeVisible();
    await page.goto("/perfil");
    await expect(page.getByRole("heading", { level: 1, name: "Chefe" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Painel administrativo/ })).toHaveCount(0);
  });

  test("dashboard, financeiro, viagens com cortesia e administradores", async ({ page }) => {
    const api = await simular(page, true);
    await page.goto("/perfil");
    await page.getByRole("link", { name: /Painel administrativo/ }).click();

    // Dashboard.
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByText("1.234")).toBeVisible();
    await expect(page.getByText("R$ 798,40")).toBeVisible();
    await expect(page.getByText("+60% contra o mês passado", { exact: false })).toBeVisible();
    await expect(page.getByRole("figure").filter({ hasText: "Cadastros" })).toBeVisible();

    // Financeiro, e o mês anterior pelas setas.
    await page.getByRole("navigation", { name: "Painel administrativo" }).getByRole("link", { name: "Financeiro" }).click();
    await expect(page.getByText("dezembro de 2026")).toBeVisible();
    await expect(page.getByRole("cell", { name: "Carnaval 2027" })).toBeVisible();
    await page.getByRole("button", { name: "Mês anterior" }).click();
    await expect(page).toHaveURL(/mes=2026-11/);
    await expect(page.getByText("novembro de 2026")).toBeVisible();

    // Viagens: busca, detalhe e o Passe de cortesia.
    await page.getByRole("navigation", { name: "Painel administrativo" }).getByRole("link", { name: "Viagens" }).click();
    await page.getByLabel("Buscar viagem").fill("nada disso");
    await expect(page.getByText("Nenhuma viagem com esse filtro.")).toBeVisible();
    await page.getByLabel("Buscar viagem").fill("ana@");
    await page.getByRole("link", { name: /Carnaval 2027/ }).click();
    await expect(page.getByRole("heading", { name: "Carnaval 2027" })).toBeVisible();
    await expect(page.getByText("ana@exemplo.com")).toBeVisible();
    await page.getByRole("button", { name: "Dar o Passe Galera" }).click();
    await expect(page.getByText("Conte o motivo da cortesia.")).toBeVisible();
    await page.getByLabel("Motivo").fill("Parceria");
    await page.getByRole("button", { name: "Dar o Passe Galera" }).click();
    await expect(page.getByRole("cell", { name: /Cortesia/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Passe de cortesia" })).toHaveCount(0);
    expect(api.cortesia()).toEqual({ passe: "galera", motivo: "Parceria" });

    // Administradores: dar e tirar acesso; o fixo e você não têm o botão de tirar.
    await page.getByRole("navigation", { name: "Painel administrativo" }).getByRole("link", { name: "Administradores" }).click();
    await expect(page.getByRole("button", { name: /Tirar o acesso de Chefe/ })).toHaveCount(0);
    await page.getByLabel("E-mail da conta").fill("ninguem@exemplo.com");
    await page.getByRole("button", { name: "Dar acesso" }).click();
    await expect(page.getByText("Essa pessoa ainda não tem conta.", { exact: false })).toBeVisible();
    await page.getByLabel("E-mail da conta").fill("caio@exemplo.com");
    await page.getByRole("button", { name: "Dar acesso" }).click();
    await expect(page.getByText("Caio agora é administrador.")).toBeVisible();
    await page.getByRole("button", { name: "Tirar o acesso de Bia" }).click();
    await page.getByRole("button", { name: "Tirar acesso" }).click();
    await expect(page.getByText("bia@exemplo.com")).toHaveCount(0);
  });

  test("integrações: ordem e liga-desliga, com uma sempre ligada", async ({ page }) => {
    const api = await simular(page, true);
    await page.goto("/admin");
    await page.getByRole("navigation", { name: "Painel administrativo" }).getByRole("link", { name: "Integrações" }).click();
    const lugares = page.getByRole("region", { name: "Busca de lugares" });
    await expect(lugares.getByText("Falta configurar na Railway", { exact: false })).toBeVisible();
    await expect(lugares.getByRole("button", { name: "Salvar" })).toBeDisabled();
    await lugares.getByRole("button", { name: "Subir Google Places" }).click();
    await lugares.getByRole("switch", { name: "OpenStreetMap (Photon) ligada" }).click();
    await expect(lugares.getByRole("switch", { name: "Google Places ligada" })).toBeDisabled();
    await expect(lugares.getByText("Pelo menos uma opção fica ligada.")).toBeVisible();
    await lugares.getByRole("button", { name: "Salvar" }).click();
    await expect(lugares.getByText("Salvo. Vale a partir de agora.")).toBeVisible();
    await expect(lugares.getByText(/Mudou em .*por Chefe/)).toBeVisible();
    expect(api.salvas).toEqual([[{ id: "google", ativa: true }, { id: "osm", ativa: false }]]);
  });

  test("cancelamentos: aprova com o estorno e recusa com resposta", async ({ page }) => {
    const api = await simular(page, true);
    await page.goto("/admin");
    await page.getByRole("navigation", { name: "Painel administrativo" }).getByRole("link", { name: "Cancelamentos" }).click();
    await expect(page.getByRole("heading", { name: "2 pendentes" })).toBeVisible();

    const ana = page.getByRole("listitem", { name: "Passe Viagem de Ana" });
    await expect(ana.getByText("A viagem foi cancelada")).toBeVisible();
    await ana.getByRole("button", { name: "Aprovar" }).click();
    await page.getByRole("button", { name: "Aprovar e estornar" }).click();
    await expect(page.getByRole("heading", { name: "1 pendente" })).toBeVisible();
    await expect(ana).toHaveCount(0);

    const bia = page.getByRole("listitem", { name: "Passe Galera de Bia" });
    await bia.getByRole("button", { name: "Recusar" }).click();
    await expect(page.getByRole("button", { name: "Recusar", exact: true }).last()).toBeDisabled();
    await page.getByLabel("Resposta para quem pediu").fill("O prazo já tinha passado.");
    await page.getByRole("alertdialog").getByRole("button", { name: "Recusar" }).click();
    await expect(page.getByText("Nenhum pedido esperando. Tudo em dia!")).toBeVisible();

    await page.getByRole("radio", { name: "Todos" }).click();
    await expect(page.getByRole("listitem", { name: "Passe Viagem de Ana" }).getByText("Estornado na Pagar.me", { exact: false })).toBeVisible();
    await expect(page.getByRole("listitem", { name: "Passe Galera de Bia" }).getByText("O prazo já tinha passado.")).toBeVisible();
    expect(api.decisoes).toEqual([{ id: "x1", acao: "aprovar" }, { id: "x2", acao: "recusar", resposta: "O prazo já tinha passado." }]);
  });

  test("a equipe cancela uma compra do financeiro: Pix estorna, App Store só tira o Passe", async ({ page }) => {
    const { cancelamentosDaEquipe } = await simular(page, true);
    await page.goto("/admin/financeiro");
    const ana = page.getByRole("row", { name: /Ana/ });
    await expect(ana.getByText("Pix")).toBeVisible();
    await ana.getByRole("button", { name: "Cancelar o Passe Galera de Ana" }).click();
    const dialogo = page.getByRole("alertdialog");
    await expect(dialogo.getByRole("heading", { name: "Cancelar e estornar R$ 49,90?" })).toBeVisible();
    await expect(dialogo).toContainText("O valor volta inteiro para Ana pela Pagar.me e Carnaval 2027 perde o Passe Galera.");
    const confirmar = dialogo.getByRole("button", { name: "Cancelar e estornar" });
    await expect(confirmar).toBeDisabled();
    await dialogo.getByLabel(/Motivo/).fill("Cobrança em duplicidade");
    await confirmar.click();
    await expect(ana.getByText("Estornada", { exact: true })).toBeVisible();
    await expect(ana.getByText("Estornada. Pela equipe: Cobrança em duplicidade")).toBeVisible();
    await expect(ana.getByRole("button", { name: /Cancelar/ })).toHaveCount(0);

    const caio = page.getByRole("row", { name: /Caio/ });
    await expect(caio.getByText("App Store")).toBeVisible();
    await caio.getByRole("button", { name: "Cancelar o Passe Viagem de Caio" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("reportaproblem.apple.com");
    await page.getByRole("alertdialog").getByLabel(/Motivo/).fill("Pedido pelo suporte");
    await page.getByRole("alertdialog").getByRole("button", { name: "Cancelar o Passe" }).click();
    await expect(caio.getByText("Cancelada", { exact: true })).toBeVisible();
    expect(cancelamentosDaEquipe).toEqual([
      { id: "c1", motivo: "Cobrança em duplicidade" },
      { id: "c3", motivo: "Pedido pelo suporte" },
    ]);
  });

  test("a equipe para a renovação ou cancela e estorna uma Assinatura; a da App Store não", async ({ page }) => {
    const { cancelamentosDaEquipe } = await simular(page, true);
    await page.goto("/admin/financeiro");
    const dani = page.getByRole("row", { name: /Dani/ });
    await expect(dani.getByText("Ativa", { exact: true })).toBeVisible();
    await dani.getByRole("button", { name: "Parar a renovação da Assinatura mensal de Dani" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("continua valendo até");
    await page.getByRole("alertdialog").getByLabel(/Motivo/).fill("Pedido pelo suporte");
    await page.getByRole("alertdialog").getByRole("button", { name: "Parar a renovação" }).click();
    await expect(dani.getByText("Sem renovar")).toBeVisible();
    await expect(dani.getByRole("button", { name: /Parar a renovação/ })).toHaveCount(0);

    await dani.getByRole("button", { name: "Cancelar e estornar a Assinatura mensal de Dani" }).click();
    await expect(page.getByRole("alertdialog").getByRole("heading", { name: "Cancelar agora e estornar R$ 24,90?" })).toBeVisible();
    await page.getByRole("alertdialog").getByLabel(/Motivo/).fill("Cobrança indevida");
    await page.getByRole("alertdialog").getByRole("button", { name: "Cancelar e estornar" }).click();
    await expect(dani.getByText("Estornada", { exact: true })).toBeVisible();
    await expect(dani.getByText(/Pela equipe: Cobrança indevida/)).toBeVisible();

    const edu = page.getByRole("row", { name: /Edu/ });
    await expect(edu.getByText("App Store", { exact: true })).toBeVisible();
    await expect(edu.getByText(/só quem assina cancela/)).toBeVisible();
    await expect(edu.getByRole("button")).toHaveCount(0);
    expect(cancelamentosDaEquipe).toEqual([
      { id: "a1", motivo: "Pedido pelo suporte", quando: "renovacao" },
      { id: "a1", motivo: "Cobrança indevida", quando: "agora" },
    ]);
  });
});
