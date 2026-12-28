import { expect, test, type Page } from "@playwright/test";

// Fluxo da 1.0 no site com a API simulada (dados inventados). Sem VITE_API_URL, só o aviso.
const API = (process.env.VITE_API_URL ?? "").replace(/\/$/, "");

type Usuario = { id: string; email: string; nome: string | null };
type Membro = { id: string; nome: string; papel: "organizador" | "membro"; entrouEm: string; voce: boolean; bloqueado?: boolean };

/** API em memória: o bastante para o caminho feliz e os erros que a tela mostra. */
async function simularApi(page: Page, inicial: { usuario?: Usuario } = {}) {
  let usuario: Usuario | null = inicial.usuario ?? null;
  const denuncias: unknown[] = [];
  const itens: { id: string; viagemId: string; data: string; hora: string | null; titulo: string; detalhe: string | null; tipo: string; opcional: boolean; vou: boolean; totalVao: number }[] = [];
  const bloqueados = new Map<string, string>();
  const notificacoes: { id: string; tipo: string; texto: string; viagemId: string | null; viagem: { id: string; nome: string } | null; link: string; lida: boolean; criadoEm: string }[] = [
    { id: "n1", tipo: "membro_entrou", texto: "Carla entrou na viagem. Agora são 3 no grupo.", viagemId: "v-carnaval", viagem: { id: "v-carnaval", nome: "Carnaval 2027" }, link: "/viagens/v-carnaval", lida: false, criadoEm: new Date().toISOString() },
    // Aviso da conta: aparece na lista geral, fora de qualquer viagem.
    { id: "n0", tipo: "compra_concluida", texto: "Pagamento confirmado! O Passe Viagem de Réveillon está liberado.", viagemId: null, viagem: null, link: "/compras", lida: true, criadoEm: new Date(Date.now() - 3 * 86_400_000).toISOString() },
  ];
  const silenciadas = new Set<string>();
  let celular = true;
  const viagens: { id: string; nome: string; destino: string; dataIda: string; dataVolta: string; codigo: string; membros: Membro[]; destinos?: { lugarId: string }[]; plano?: { plano: string; nome: string; origem: string; membros: number; pessoas: number | null } }[] = [];
  /** As cidades que o "Google" conhece (2.1). */
  const cidades: Record<string, { nome: string; estado: string }> = { trancoso: { nome: "Trancoso, BA", estado: "Bahia" }, ilhabela: { nome: "Ilhabela, SP", estado: "São Paulo" } };
  const convidada = {
    id: "v-carnaval",
    nome: "Carnaval 2027",
    destino: "Ilhabela, SP",
    dataIda: "2027-02-06",
    dataVolta: "2027-02-10",
    codigo: "VJ7K2MPQ",
    membros: [{ id: "u-bia", nome: "Bia", papel: "organizador", entrouEm: "2026-11-01T12:00:00Z", voce: false }] as Membro[],
  };

  const detalhe = (v: (typeof viagens)[number]) => ({
    id: v.id,
    nome: v.nome,
    destino: v.destino,
    dataIda: v.dataIda,
    dataVolta: v.dataVolta,
    papel: v.membros.find((m) => m.voce)?.papel ?? "membro",
    ...(v.plano ? { plano: v.plano } : {}),
    // Quem criou é o primeiro da lista (o organizador principal).
    principal: v.membros[0]?.voce === true,
    destinos: (v.destinos ?? []).map((d) => ({ id: d.lugarId, lugarId: d.lugarId, nome: cidades[d.lugarId]!.nome, cidadeNome: cidades[d.lugarId]!.nome.split(",")[0], paisCodigo: "BR", paisNome: "Brasil", estadoNome: cidades[d.lugarId]!.estado, estadoSigla: null, lat: null, lng: null })),
    pendencias: { destinos: !v.destinos?.length, acomodacao: true, locomocao: true },
    locomocao: { modo: null, meios: [] },
    semAcomodacao: false,
    carros: true,
    convite: { codigo: v.codigo, link: `https://www.viajuntoapp.com.br/c/${v.codigo}` },
    membros: v.membros.map((m) => {
      const bloqueado = bloqueados.has(m.id);
      return { ...m, nome: bloqueado ? "Pessoa bloqueada" : m.nome, bloqueado, principal: m.id === v.membros[0]?.id };
    }),
  });

  await page.route(`${API}/**`, async (rota) => {
    const req = rota.request();
    const caminho = new URL(req.url()).pathname;
    const chave = `${req.method()} ${caminho}`;
    const corpo = req.postData() ? JSON.parse(req.postData()!) : {};
    const json = (status: number, dados?: unknown) =>
      rota.fulfill({ status, contentType: "application/json", body: dados === undefined ? "" : JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
    const logado = req.headers().authorization === "Bearer tok";

    if (req.method() === "OPTIONS") return rota.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    if (chave === "POST /auth/codigo") return json(204);
    if (chave === "POST /auth/entrar") {
      if (corpo.codigo !== "123456") return json(400, { erro: "Código errado. Confira e tente de novo.", codigo: "codigo_invalido" });
      usuario ??= { id: "u-ana", email: corpo.email, nome: null };
      return json(200, { token: "tok", usuario, novo: !usuario.nome });
    }
    if (chave === "GET /convites/VJ7K2MPQ")
      return json(200, { codigo: "VJ7K2MPQ", viagem: { nome: convidada.nome, destino: convidada.destino, dataIda: convidada.dataIda, dataVolta: convidada.dataVolta }, organizador: "Bia", totalMembros: convidada.membros.length });
    if (!logado || !usuario) return json(401, { erro: "Entre de novo.", codigo: "nao_autenticado" });

    if (chave === "GET /eu") return json(200, usuario);
    if (chave === "GET /lugares/paises")
      return json(200, [
        { codigo: "BR", nome: "Brasil", temEstado: true, rotuloEstado: "Estado" },
        { codigo: "PT", nome: "Portugal", temEstado: false, rotuloEstado: null },
      ]);
    if (chave === "GET /lugares/sugestoes") {
      const q = new URL(req.url()).searchParams;
      const termo = q.get("q")!.toLowerCase();
      if (q.get("tipo") === "estado") return json(200, [{ id: "ba", texto: "Bahia", secundario: "Brasil" }, { id: "sp", texto: "São Paulo", secundario: "Brasil" }].filter((e) => e.texto.toLowerCase().startsWith(termo)));
      if (q.get("tipo") === "cidade")
        return json(200, Object.entries(cidades).filter(([id, c]) => id.startsWith(termo.split(",")[0]!) && c.estado === q.get("estado")).map(([id, c]) => ({ id, texto: c.nome.split(",")[0], secundario: `${c.nome.split(", ")[1]}, Brasil` })));
      return json(200, [{ id: "casa", texto: "Rua das Flores, 20", secundario: "Itaguá, Ubatuba - SP, Brasil" }]);
    }
    if (chave === "PATCH /eu" && typeof corpo.notificacoes === "boolean") {
      celular = corpo.notificacoes;
      return json(200, { ...usuario, notificacoes: celular });
    }
    if (chave === "PATCH /eu") return json(200, (usuario = { ...usuario, nome: corpo.nome }));
    if (chave === "POST /auth/sair") return json(204);
    if (chave === "GET /viagens")
      return json(200, viagens.map((v) => ({ ...detalhe(v), totalMembros: v.membros.length, plano: { plano: "gratuito", nome: "Gratuito", origem: "gratuito", membros: 6 }, esperandoPasse: false })));
    if (chave === "POST /viagens") {
      const destino = corpo.destinos?.length ? cidades[corpo.destinos[0].lugarId]!.nome : (corpo.destino ?? "A definir");
      const v = { id: `v${viagens.length + 1}`, ...corpo, destino, codigo: "NOVA2026", membros: [{ id: usuario.id, nome: usuario.nome!, papel: "organizador", entrouEm: "2026-12-03T12:00:00Z", voce: true }] };
      viagens.push(v);
      return json(201, detalhe(v));
    }
    if (chave === "POST /convites/VJ7K2MPQ/entrar") {
      convidada.membros.push({ id: usuario.id, nome: usuario.nome!, papel: "membro", entrouEm: "2026-12-03T12:00:00Z", voce: true });
      viagens.push(convidada);
      return json(200, { viagemId: convidada.id, jaEraMembro: false });
    }
    if (chave === "POST /denuncias") {
      denuncias.push(corpo);
      return json(201, { recebida: true });
    }
    if (chave === "GET /bloqueios") return json(200, [...bloqueados].map(([id, nome]) => ({ id, nome })));
    if (chave === "POST /bloqueios") {
      const nome = convidada.membros.find((m) => m.id === corpo.usuarioId)?.nome ?? "Sem nome";
      bloqueados.set(corpo.usuarioId, nome);
      return json(200, { id: corpo.usuarioId, nome });
    }
    if (req.method() === "DELETE" && caminho.startsWith("/bloqueios/")) {
      bloqueados.delete(caminho.split("/").pop()!);
      return json(204);
    }
    if (chave === "GET /notificacoes") {
      const viagemId = new URL(req.url()).searchParams.get("viagemId");
      const minhas = notificacoes.filter((n) => (n.viagemId === null || viagens.some((x) => x.id === n.viagemId)) && (!viagemId || n.viagemId === viagemId));
      return json(200, { naoLidas: minhas.filter((n) => !n.lida).length, itens: minhas });
    }
    if (chave === "GET /notificacoes/preferencias") return json(200, { celular, viagens: viagens.map((x) => ({ id: x.id, nome: x.nome, dataIda: x.dataIda, dataVolta: x.dataVolta, ligadas: !silenciadas.has(x.id) })) });
    if (req.method() === "PUT" && caminho.startsWith("/notificacoes/preferencias/viagens/")) {
      const id = caminho.split("/").pop()!;
      if (corpo.ligadas) silenciadas.delete(id);
      else silenciadas.add(id);
      return json(204);
    }
    if (chave === "POST /notificacoes/lidas") {
      notificacoes.forEach((n) => (n.lida = n.lida || !corpo.viagemId || n.viagemId === corpo.viagemId));
      return json(204);
    }
    const notificacao = notificacoes.find((n) => chave === `POST /notificacoes/${n.id}/lida`);
    if (notificacao) {
      notificacao.lida = true;
      return json(204);
    }
    const v = viagens.find((x) => caminho.startsWith(`/viagens/${x.id}`));
    if (v && chave === `GET /viagens/${v.id}`) return json(200, detalhe(v));
    if (v && chave === `GET /viagens/${v.id}/roteiro`) {
      const dias: string[] = [];
      for (let d = new Date(`${v.dataIda}T12:00:00Z`); d.toISOString().slice(0, 10) <= v.dataVolta; d.setUTCDate(d.getUTCDate() + 1)) dias.push(d.toISOString().slice(0, 10));
      return json(200, { dias: dias.map((data) => ({ data, titulo: null, aviso: null, itens: itens.filter((i) => i.viagemId === v.id && i.data === data) })) });
    }
    if (v && chave === `POST /viagens/${v.id}/roteiro`) {
      const item = { id: `i${itens.length + 1}`, viagemId: v.id, ...corpo, vou: false, totalVao: 0 };
      itens.push(item);
      return json(201, item);
    }
    const item = itens.find((i) => caminho === `/viagens/${v?.id}/roteiro/${i.id}/eu-vou`);
    if (item && req.method() === "PUT") {
      if (item.vou !== corpo.vou) item.totalVao += corpo.vou ? 1 : -1;
      item.vou = corpo.vou;
      return json(200, item);
    }
    const papel = caminho.match(/^\/viagens\/([^/]+)\/membros\/([^/]+)\/papel$/);
    if (papel && req.method() === "PUT") {
      const viagem = viagens.find((x) => x.id === papel[1])!;
      viagem.membros.find((m) => m.id === papel[2])!.papel = corpo.papel;
      return json(200, detalhe(viagem));
    }
    if (v && chave === `PATCH /viagens/${v.id}`) {
      Object.assign(v, corpo);
      return json(200, detalhe(v));
    }
    return json(404, { erro: "Não achei.", codigo: "nao_encontrado" });
  });
  return { denuncias, viagens };
}

test.describe("conta, viagens e convite (API simulada)", () => {
  test.skip(!API, "sem VITE_API_URL o login só avisa que abre em breve");

  test("primeiro acesso: e-mail, código, nome, criar viagem e convidar", async ({ page }) => {
    await simularApi(page);
    await page.goto("/viagens");
    await expect(page).toHaveURL(/\/entrar$/);

    await page.getByLabel("Seu e-mail").fill(" Ana@Exemplo.com ");
    await page.getByRole("button", { name: "Receber código" }).click();
    await expect(page.getByText("ana@exemplo.com")).toBeVisible();

    await page.getByLabel("Código de 6 números").fill("000000");
    await expect(page.getByText("Código errado. Confira e tente de novo.")).toBeVisible();
    await page.getByLabel("Código de 6 números").fill("123456");

    await expect(page.getByRole("heading", { name: "Como a galera te chama?" })).toBeVisible();
    await page.getByLabel("Nome ou apelido").fill("Ana");
    await page.getByRole("button", { name: "Continuar" }).click();

    await expect(page.getByRole("heading", { name: "Bora planejar a próxima?" })).toBeVisible();
    await page.getByRole("link", { name: "Criar viagem" }).click();
    await page.getByLabel("Nome da viagem").fill("Réveillon da turma");
    // Destino pelo campo inteligente: o Brasil já vem escolhido, depois o estado e a cidade.
    await page.getByRole("combobox", { name: "Estado" }).fill("Bah");
    await page.getByRole("option", { name: /Bahia/ }).click();
    await page.getByRole("combobox", { name: "Cidade" }).fill("tran");
    await page.getByRole("option", { name: /Trancoso/ }).click();
    await expect(page.getByRole("list", { name: "Destinos escolhidos" }).getByText("Trancoso, BA")).toBeVisible();
    // O aviso de sucesso fica logo embaixo da busca, para a pessoa ver que a cidade entrou.
    await expect(page.getByRole("status").filter({ hasText: "Trancoso, BA entrou nos destinos!" })).toBeVisible();
    await page.getByRole("combobox", { name: "Cidade" }).fill("tran");
    await page.getByRole("option", { name: /Trancoso/ }).click();
    await expect(page.getByRole("status").filter({ hasText: "Trancoso, BA já está nos destinos." })).toBeVisible();
    await page.getByLabel("Ida", { exact: true }).fill("2027-01-03");
    await page.getByLabel("Volta").fill("2026-12-29");
    await page.getByRole("button", { name: "Criar viagem" }).click();
    await expect(page.getByText("A volta precisa ser no mesmo dia da ida ou depois.")).toBeVisible();
    await page.getByLabel("Ida", { exact: true }).fill("2026-12-29");
    await page.getByLabel("Volta").fill("2027-01-03");
    await page.getByRole("button", { name: "Criar viagem" }).click();

    await expect(page.getByRole("heading", { name: "Viagem criada!" })).toBeVisible();
    await expect(page.getByText("NOVA-2026")).toBeVisible();
    await page.getByRole("link", { name: "Ir para a viagem" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Réveillon da turma" })).toBeVisible();
    await expect(page.getByText("Organiza a viagem")).toBeVisible();
    await expect(page.getByText("Trancoso, BA")).toBeVisible();
    await expect(page.getByText("Falta definir acomodação e locomoção.")).toBeVisible();

    // A sessão fica salva: recarregar continua logado.
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Réveillon da turma" })).toBeVisible();

    // Em Suas viagens, cada cartão mostra o plano da viagem.
    await page.goto("/viagens");
    const cartao = page.getByRole("link", { name: /Réveillon da turma/ });
    await expect(cartao.getByText("Você organiza")).toBeVisible();
    await expect(cartao.getByText("Gratuito")).toBeVisible();
  });

  test("convite aberto sem login: entra, informa o nome e volta para o convite", async ({ page }) => {
    await simularApi(page);
    await page.goto("/c/vj7k-2mpq");
    await expect(page.getByRole("heading", { name: "Carnaval 2027" })).toBeVisible();
    await expect(page.getByText("Bia chamou você para")).toBeVisible();
    await page.getByRole("button", { name: "Entrar para aceitar" }).click();

    await page.getByLabel("Seu e-mail").fill("ana@exemplo.com");
    await page.getByRole("button", { name: "Receber código" }).click();
    await page.getByLabel("Código de 6 números").fill("123456");
    await page.getByLabel("Nome ou apelido").fill("Ana");
    await page.getByRole("button", { name: "Continuar" }).click();

    await expect(page).toHaveURL(/\/c\/VJ7K2MPQ$/);
    await page.getByRole("button", { name: "Entrar na viagem" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Carnaval 2027" })).toBeVisible();
    await expect(page.getByText("Quem vai (2)")).toBeVisible();
  });

  test("denuncia e bloqueia alguém da viagem; desbloqueia no perfil", async ({ page }) => {
    const api = await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/c/VJ7K2MPQ");
    await page.getByRole("button", { name: "Entrar na viagem" }).click();

    await page.getByRole("link", { name: "Bia: opções" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Bia" })).toBeVisible();
    await page.getByRole("link", { name: "Denunciar" }).click();
    await page.getByRole("button", { name: "Enviar denúncia" }).click();
    await expect(page.getByText("Escolha um motivo.")).toBeVisible();
    await page.getByRole("radio", { name: "Assédio ou ameaça" }).check({ force: true });
    await page.getByLabel("Quer contar mais? (opcional)").fill("Mensagens agressivas");
    await page.getByRole("button", { name: "Enviar denúncia" }).click();
    await expect(page.getByRole("heading", { name: "Denúncia enviada" })).toBeVisible();
    expect(api.denuncias).toEqual([{ alvo: "membro", viagemId: "v-carnaval", usuarioId: "u-bia", motivo: "assedio", detalhe: "Mensagens agressivas" }]);

    await page.getByRole("button", { name: "Bloquear Bia também" }).click();
    await expect(page.getByText("Bloqueio feito. Você pode desfazer no seu perfil.")).toBeVisible();
    await page.getByRole("button", { name: "Voltar" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Pessoa bloqueada" })).toBeVisible();

    await page.goto("/bloqueados");
    await expect(page.getByText("Bia")).toBeVisible();
    await page.getByRole("button", { name: "Desbloquear" }).click();
    await expect(page.getByText("Você não bloqueou ninguém.")).toBeVisible();
  });

  test("quem criou faz alguém organizador e desfaz", async ({ page }) => {
    const api = await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/viagens/nova");
    await page.getByLabel("Nome da viagem").fill("Carnaval 2027");
    await page.getByLabel("Ida", { exact: true }).fill("2027-02-06");
    await page.getByLabel("Volta").fill("2027-02-10");
    await page.getByRole("button", { name: "Criar viagem" }).click();
    await expect(page.getByRole("link", { name: "Ir para a viagem" })).toBeVisible();
    api.viagens[0]!.membros.push({ id: "u-carla", nome: "Carla", papel: "membro", entrouEm: "2026-12-04T12:00:00Z", voce: false });
    await page.goto(`/viagens/${api.viagens[0]!.id}/pessoa/u-carla`);

    await expect(page.getByRole("heading", { level: 1, name: "Carla" })).toBeVisible();
    await page.getByRole("button", { name: "Fazer organizador" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Fazer organizador" }).click();
    await expect(page.getByText("Organiza a viagem")).toBeVisible();
    expect(api.viagens[0]!.membros[1]!.papel).toBe("organizador");

    await page.getByRole("button", { name: "Tirar da organização" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Tirar" }).click();
    await expect(page.getByRole("button", { name: "Fazer organizador" })).toBeVisible();
    expect(api.viagens[0]!.membros[1]!.papel).toBe("membro");
  });

  test("no Gratuito, o desafio sai das sugestões e o prazo leva dia e hora", async ({ page }) => {
    const api = await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    let criado: Record<string, unknown> | null = null;
    await page.route(`${API}/viagens/v1/desafios`, (rota) => {
      if (rota.request().method() !== "POST") return rota.fallback();
      criado = JSON.parse(rota.request().postData()!);
      return rota.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ id: "d1" }), headers: { "access-control-allow-origin": "*" } });
    });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/viagens/nova");
    await page.getByLabel("Nome da viagem").fill("Carnaval 2027");
    await page.getByLabel("Ida", { exact: true }).fill("2027-02-06");
    await page.getByLabel("Volta").fill("2027-02-10");
    await page.getByRole("button", { name: "Criar viagem" }).click();
    await expect(page.getByRole("link", { name: "Ir para a viagem" })).toBeVisible();
    api.viagens[0]!.plano = { plano: "gratuito", nome: "Gratuito", origem: "gratuito", membros: 5, pessoas: 5 };
    await page.goto("/viagens/v1/criar-desafio");

    await page.getByRole("tab", { name: "Desafio" }).click();
    await expect(page.getByText("No Gratuito, escolha uma das sugestões.", { exact: false })).toBeVisible();
    await expect(page.getByPlaceholder("Ex.: Primeiro a entrar no mar")).toHaveCount(0);
    await page.getByRole("button", { name: "Lançar desafio" }).click();
    await expect(page.getByText("Escolha uma das sugestões.", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Usar a ideia: Provar uma comida típica" }).click();
    await page.getByText("Data e hora", { exact: true }).click();
    await page.getByRole("button", { name: "Lançar desafio" }).click();
    await expect(page.getByText("Escolha o dia do prazo.")).toBeVisible();
    await page.getByLabel("Dia do prazo").fill("2030-02-08");
    await page.getByLabel("Horário do prazo").fill("20:00");
    await page.getByRole("button", { name: "Lançar desafio" }).click();
    await expect.poll(() => criado).toMatchObject({ tipo: "desafio", titulo: "Provar uma comida típica", encerraEm: new Date(2030, 1, 8, 20, 0).toISOString() });
  });

  test("1.1: o organizador preenche o roteiro e marca \"Eu vou\"", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/viagens/nova");
    await page.getByLabel("Nome da viagem").fill("Carnaval 2027");
    await page.getByLabel("Ida", { exact: true }).fill("2027-02-06");
    await page.getByLabel("Volta").fill("2027-02-10");
    await page.getByRole("button", { name: "Criar viagem" }).click();
    await page.getByRole("link", { name: "Ir para a viagem" }).click();

    // As Informações saíram da viagem e foram para cada acomodação (decisão 29).
    await expect(page.getByRole("link", { name: /^Informações/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^Carros/ })).toHaveCount(0);
    await page.getByRole("link", { name: /^Roteiro/ }).click();
    await page.getByRole("tab", { name: "Dom 7" }).click();
    await page.getByRole("link", { name: "Adicionar programa" }).click();
    await page.getByRole("button", { name: "Adicionar ao roteiro" }).click();
    await expect(page.getByText("Dê um nome para o programa.")).toBeVisible();
    await page.getByLabel("Nome do programa").fill("Bloco Pirata");
    await page.getByLabel("Hora").fill("15:00");
    await page.getByText("Festa ou bloco").click();
    await page.getByText("Programa opcional").click();
    await page.getByRole("button", { name: "Adicionar ao roteiro" }).click();

    await expect(page.getByRole("tab", { name: "Dom 7" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Festa ou bloco")).toBeVisible();
    await expect(page.getByText("Opcional · 0 vão")).toBeVisible();
    await page.getByRole("checkbox", { name: "Eu vou: Bloco Pirata" }).click();
    await expect(page.getByText("Opcional · 1 vai")).toBeVisible();
  });

  test("notificações gerais: o sino do topo abre a lista com a viagem de cada aviso, e dá para silenciar uma viagem", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/c/VJ7K2MPQ");
    await page.getByRole("button", { name: "Entrar na viagem" }).click();
    await expect(page).toHaveURL(/\/viagens\/v-carnaval$/);

    // O sino fica no topo, fora da viagem.
    await page.getByRole("banner").getByRole("link", { name: "Notificações: 1 não lidas" }).click();
    await expect(page).toHaveURL(/\/notificacoes$/);
    await expect(page.getByRole("heading", { level: 1, name: "Notificações" })).toBeVisible();
    const hoje = page.getByRole("region", { name: "Hoje" });
    await expect(hoje.getByText("Carnaval 2027")).toBeVisible();
    await expect(page.getByRole("region", { name: "Antes" }).getByText("Sua conta")).toBeVisible();

    // O link antigo, de dentro da viagem, abre a lista filtrada.
    await page.goto("/viagens/v-carnaval/notificacoes");
    await expect(page).toHaveURL(/\/notificacoes\?viagem=v-carnaval/);
    await expect(page.getByText("Só Carnaval 2027")).toBeVisible();
    await expect(page.getByText("Sua conta")).toHaveCount(0);

    await page.getByRole("button", { name: /Não lida: Carla entrou na viagem/ }).click();
    await expect(page).toHaveURL(/\/viagens\/v-carnaval$/);
    await expect(page.getByRole("banner").getByRole("link", { name: "Notificações", exact: true })).toBeVisible();

    // Preferências: silencia a viagem no celular.
    await page.getByRole("banner").getByRole("link", { name: "Notificações", exact: true }).click();
    await page.getByRole("link", { name: "Preferências de notificação" }).click();
    const daViagem = page.getByRole("switch", { name: "Avisos de Carnaval 2027" });
    await expect(daViagem).toHaveAttribute("aria-checked", "true");
    await daViagem.click();
    await expect(daViagem).toHaveAttribute("aria-checked", "false");
    await expect(page.getByText("Em silêncio no celular")).toBeVisible();
    await page.getByRole("switch", { name: "Avisos no celular" }).click();
    await expect(daViagem).toBeDisabled();
  });

  test("1.3: lança uma despesa com a divisão da API, paga o acerto e cadastra a chave Pix", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    const ana = { id: "u-ana", nome: "Ana", saiu: false };
    const bia = { id: "u-bia", nome: "Bia", saiu: false };
    const despesas: { id: string; descricao: string; valor: number; categoria?: string; categoriaNome?: string | null }[] = [{ id: "d1", descricao: "Mercado", valor: 12000 }];
    const avisos: unknown[] = [];
    let pix: unknown = null;
    // Rotas da 1.3 por cima da API simulada; o resto segue para ela.
    await page.route(`${API}/**`, async (rota) => {
      const req = rota.request();
      const chave = `${req.method()} ${new URL(req.url()).pathname}`;
      const corpo = req.postData() ? JSON.parse(req.postData()!) : {};
      const json = (status: number, dados?: unknown) =>
        rota.fulfill({ status, contentType: "application/json", body: dados === undefined ? "" : JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      const aguardando = avisos.length > 0;
      if (chave === "GET /viagens/v-carnaval/contas")
        return json(200, {
          total: despesas.reduce((s, d) => s + d.valor, 0),
          porPessoa: 6000,
          pessoas: 2,
          saldo: -6000,
          devo: [{ para: bia, valor: 6000, situacao: aguardando ? "aguardando" : "pendente" }],
          recebo: 0,
          paraConfirmar: 0,
          despesas: despesas.map((d) => ({ categoria: "mercado", ...d, pagoPor: bia, divisao: "igual", grupo: null, participantes: 2, minhaParte: d.valor / 2, criadoEm: "2026-12-03T12:00:00Z", podeEditar: false })),
        });
      if (chave === "GET /viagens/v-carnaval/grupos") return json(200, []);
      if (chave === "GET /viagens/v-carnaval/categorias") return json(200, ["Passeios"]);
      if (chave === "POST /viagens/v-carnaval/despesas/simular") return json(200, { partes: [ana, bia].map((p) => ({ pessoa: p, valor: corpo.valor / 2 })) });
      if (chave === "POST /viagens/v-carnaval/despesas") {
        despesas.unshift({ id: `d${despesas.length + 1}`, descricao: corpo.descricao, valor: corpo.valor, categoria: corpo.categoria, categoriaNome: corpo.categoriaNome ?? null });
        return json(201, {});
      }
      if (chave === "GET /viagens/v-carnaval/acerto")
        return json(200, {
          semSimplificar: 1,
          transferencias: [{ de: ana, para: bia, valor: 6000, situacao: aguardando ? "aguardando" : "pendente", pagamentoId: aguardando ? "p1" : null }],
          minhas: [{ para: bia, valor: 6000, situacao: aguardando ? "aguardando" : "pendente", pagamentoId: aguardando ? "p1" : null, pix: { tipo: "telefone", chave: "+5511987654321", copiaECola: "000201-teste" } }],
          paraConfirmar: [],
          meusAvisos: aguardando ? [{ id: "p1", para: bia, valor: 6000, criadoEm: "2026-12-03T13:00:00Z" }] : [],
          pagas: [],
          saldos: [],
        });
      if (chave === "POST /viagens/v-carnaval/pagamentos") {
        avisos.push(corpo);
        return json(201, {});
      }
      if (chave === "PATCH /eu" && "pix" in corpo) {
        pix = { tipo: corpo.pix.tipo, chave: "+5511912345678" };
        return json(200, { id: "u-ana", email: "ana@exemplo.com", nome: "Ana", pix });
      }
      return rota.fallback();
    });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/c/VJ7K2MPQ");
    await page.getByRole("button", { name: "Entrar na viagem" }).click();

    await page.getByRole("link", { name: "Contas" }).click();
    await expect(page.getByText("Você deve R$ 60,00 para Bia")).toBeVisible();
    await expect(page.getByText("Bia pagou · igual para 2")).toBeVisible();

    await page.getByRole("link", { name: "Nova despesa" }).click();
    await page.getByLabel("Valor (R$)").fill("8450");
    await expect(page.getByLabel("Valor (R$)")).toHaveValue("84,50");
    await page.getByLabel("Descrição").fill("Gelo e carvão");
    await expect(page.getByText("Entre 2 pessoas: R$ 42,25 cada")).toBeVisible();
    // No "Outros", usa uma categoria que a galera já criou.
    await page.getByText("Outros", { exact: true }).click();
    await page.getByRole("button", { name: "Categoria Passeios" }).click();
    await expect(page.getByLabel("Nome da categoria (opcional)")).toHaveValue("Passeios");
    await page.getByRole("button", { name: "Lançar despesa" }).click();
    await expect(page.getByText("Gelo e carvão")).toBeVisible();
    await expect(page.getByText("Passeios · Bia pagou · igual para 2")).toBeVisible();

    await page.getByRole("link", { name: "Acertar via Pix" }).click();
    await expect(page.getByText("Chave Pix: Celular terminado em 4321")).toBeVisible();
    await page.getByRole("button", { name: "Já paguei" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Já paguei" }).click();
    await expect(page.getByText("Esperando Bia confirmar").first()).toBeVisible();
    expect(avisos).toEqual([{ para: "u-bia", valor: 6000 }]);

    await page.goto("/perfil");
    await page.getByRole("link", { name: /Chave Pix/ }).click();
    await page.getByLabel("Chave (Celular)").fill("(11) 91234-5678");
    await page.getByRole("button", { name: "Salvar chave Pix" }).click();
    await expect(page.getByText("Celular terminado em 5678")).toBeVisible();
  });

  test("1.4: entra num carro, diz que vai de ônibus, oferece um carro e usa a lista de compras", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    const ana = { id: "u-ana", nome: "Ana", voce: true };
    const bia = { id: "u-bia", nome: "Bia", voce: false };
    type Carro = { id: string; nome: string; lugares: number; alugado: boolean; reservado: boolean; saida: string | null; motorista: typeof ana | null; ocupantes: (typeof ana)[]; vagas: number; estou: boolean; podeEditar: boolean };
    const carros: Carro[] = [{ id: "c1", nome: "Carro da Bia", lugares: 4, alugado: false, reservado: false, saida: "Metrô, 7h", motorista: bia, ocupantes: [bia], vagas: 3, estou: false, podeEditar: false }];
    let eu: { modo: string | null; carroId: string | null; motorista: boolean; comprada: boolean; detalhe: string | null } = { modo: null, carroId: null, motorista: false, comprada: false, detalhe: null };
    const pedidos: unknown[] = [];
    const itens = [{ id: "i1", nome: "Carvão", quantidade: "2 sacos" as string | null, responsavel: bia as typeof bia | null, comprado: false, compradoPor: null as typeof ana | null, criadoEm: "2026-12-03T12:00:00Z" }];
    // Esta simulação só devolve o que a API devolveria; as contas de vagas ficam aqui por ser teste.
    const logistica = () => {
      const lista = carros.map((c) => ({ ...c, vagas: c.lugares - c.ocupantes.length, estou: c.ocupantes.some((o) => o.voce) }));
      return { carros: lista, semCarro: eu.modo ? [] : [ana], outros: eu.modo === "passagem" ? [{ pessoa: ana, modo: "passagem", comprada: eu.comprada, detalhe: eu.detalhe }] : [], eu };
    };
    const compras = () => ({ itens: [...itens.filter((i) => !i.comprado), ...itens.filter((i) => i.comprado)], faltam: itens.filter((i) => !i.comprado).length, comprados: itens.filter((i) => i.comprado).length });
    const tirarAna = () => carros.forEach((c) => (c.ocupantes = c.ocupantes.filter((o) => !o.voce)));
    await page.route(`${API}/**`, (rota) => {
      const req = rota.request();
      const chave = `${req.method()} ${new URL(req.url()).pathname}`;
      const corpo = req.postData() ? JSON.parse(req.postData()!) : {};
      const json = (status: number, dados: unknown) => rota.fulfill({ status, contentType: "application/json", body: JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      if (chave === "GET /viagens/v-carnaval/logistica") return json(200, logistica());
      if (chave === "POST /viagens/v-carnaval/carros/c1/ocupantes") {
        pedidos.push(["entrar", corpo]);
        tirarAna();
        carros[0]!.ocupantes.push(ana);
        eu = { modo: "carro", carroId: "c1", motorista: false, comprada: false, detalhe: null };
        return json(200, logistica());
      }
      if (chave === "PUT /viagens/v-carnaval/transporte") {
        pedidos.push(["transporte", corpo]);
        tirarAna();
        eu = { ...corpo, carroId: null, motorista: false };
        return json(200, logistica());
      }
      if (chave === "POST /viagens/v-carnaval/carros") {
        pedidos.push(["carro", corpo]);
        if (corpo.euDirijo) tirarAna();
        carros.push({ id: "c2", nome: corpo.nome, lugares: corpo.lugares, alugado: corpo.alugado, reservado: corpo.reservado, saida: corpo.saida, motorista: corpo.euDirijo ? ana : null, ocupantes: corpo.euDirijo ? [ana] : [], vagas: 0, estou: false, podeEditar: true });
        if (corpo.euDirijo) eu = { modo: "carro", carroId: "c2", motorista: true, comprada: false, detalhe: null };
        return json(201, logistica());
      }
      if (chave === "GET /viagens/v-carnaval/compras") return json(200, compras());
      if (chave === "POST /viagens/v-carnaval/compras") {
        pedidos.push(["item", corpo]);
        itens.push({ id: "i2", nome: corpo.nome, quantidade: corpo.quantidade, responsavel: corpo.responsavelId ? ana : null, comprado: false, compradoPor: null, criadoEm: "2026-12-03T13:00:00Z" });
        return json(201, compras());
      }
      if (chave === "PATCH /viagens/v-carnaval/compras/i1") {
        pedidos.push(["marcar", corpo]);
        Object.assign(itens[0]!, { comprado: corpo.comprado, compradoPor: corpo.comprado ? ana : null });
        return json(200, compras());
      }
      return rota.fallback();
    });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/c/VJ7K2MPQ");
    await page.getByRole("button", { name: "Entrar na viagem" }).click();

    // Os Carros ficam na Locomoção (decisão 29).
    await page.goto("/viagens/v-carnaval/carros");
    await expect(page.getByText("Escolha um carro com vaga ou diga como vai.")).toBeVisible();
    await expect(page.getByText("3 vagas")).toBeVisible();
    await expect(page.getByText("Sai de Metrô, 7h")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Ainda sem carro (1)" })).toBeVisible();
    await page.getByRole("button", { name: "Quero ir nesse" }).click();
    await expect(page.getByText("Você vai no Carro da Bia.")).toBeVisible();
    await expect(page.getByText("2 vagas")).toBeVisible();

    await page.getByRole("link", { name: "Vou de ônibus, avião ou por conta" }).click();
    await expect(page.getByText("Hoje você está no Carro da Bia. Salvando outro jeito, você sai do carro.")).toBeVisible();
    await page.getByRole("radio", { name: "Ônibus ou avião" }).check({ force: true });
    await page.getByRole("checkbox", { name: "Já comprei a passagem" }).check();
    await page.getByLabel("Detalhe (opcional)").fill(" Ônibus das 22h ");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Você vai de ônibus ou avião. Passagem comprada!")).toBeVisible();
    await expect(page.getByText("Passagem comprada", { exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Oferecer um carro" }).click();
    await page.getByRole("button", { name: "Oferecer carro" }).click();
    await expect(page.getByText("Dê um nome para o carro, como Carro da Ana.")).toBeVisible();
    await page.getByLabel("Nome do carro").fill("Carro alugado");
    await page.getByRole("button", { name: "Mais um lugar" }).click();
    await page.getByRole("checkbox", { name: "É carro alugado" }).check();
    await page.getByRole("checkbox", { name: "Já está reservado" }).check();
    await page.getByRole("button", { name: "Oferecer carro" }).click();
    await expect(page.getByText("Você dirige o Carro alugado.")).toBeVisible();
    await expect(page.getByText("1 de 6 lugares · alugado, reservado")).toBeVisible();

    await page.goto("/viagens/v-carnaval/compras");
    await expect(page.getByText("Falta 1 item")).toBeVisible();
    await expect(page.getByText("Fica com Bia")).toBeVisible();
    await page.getByRole("link", { name: "Adicionar item" }).click();
    await page.getByLabel("O que comprar").fill("Gelo");
    await page.getByRole("radio", { name: "Você" }).check({ force: true });
    await page.getByRole("button", { name: "Adicionar à lista" }).click();
    await expect(page.getByText("Faltam 2 itens")).toBeVisible();
    await expect(page.getByText("Fica com você")).toBeVisible();
    await page.getByRole("checkbox", { name: "Carvão: comprado" }).click();
    await expect(page.getByText("Comprado por você")).toBeVisible();
    await expect(page.getByText("Falta 1 item · 1 comprado")).toBeVisible();

    expect(pedidos).toEqual([
      ["entrar", {}],
      ["transporte", { modo: "passagem", comprada: true, detalhe: "Ônibus das 22h" }],
      ["carro", { nome: "Carro alugado", lugares: 6, alugado: true, reservado: true, saida: null, euDirijo: true }],
      ["item", { nome: "Gelo", quantidade: null, responsavelId: "u-ana", observacao: null }],
      ["marcar", { comprado: true }],
    ]);
  });

  test("1.5: cola o link da nota, divide os itens por grupo e lança nas contas", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    const LINK = "https://www.nfce.fazenda.sp.gov.br/qrcode?p=35261212345678000190650010000123451123456786|2|1|1|ABC";
    const nomes: Record<string, string> = { "u-ana": "Ana", "u-bia": "Bia" };
    const itens = [
      { descricao: "CERVEJA LATA 350ML", quantidade: 12, unidade: "UN", valorUnitario: 499, valor: 5988 },
      { descricao: "CARVAO 5KG", quantidade: 2, unidade: "UN", valorUnitario: 2490, valor: 4980 },
    ];
    let despesaId: string | null = null;
    let tentativas = 0;
    const lidas: unknown[] = [];
    const lancadas: unknown[] = [];
    const nota = () => ({ id: "n1", chave: "35261212345678000190650010000123451123456786", emitente: { nome: "MERCADO DA PRAIA LTDA", cnpj: "12345678000190" }, emitidaEm: "2026-12-05T13:22:33.000Z", total: 10968, itens, despesaId, lancada: !!despesaId });
    await page.route(`${API}/**`, async (rota) => {
      const req = rota.request();
      const chave = `${req.method()} ${new URL(req.url()).pathname}`;
      const corpo = req.postData() ? JSON.parse(req.postData()!) : {};
      const json = (status: number, dados?: unknown) =>
        rota.fulfill({ status, contentType: "application/json", body: JSON.stringify(dados ?? null), headers: { "access-control-allow-origin": "*" } });
      if (chave === "GET /viagens/v-carnaval/contas") return json(200, { total: 0, porPessoa: 0, pessoas: 2, saldo: 0, devo: [], recebo: 0, paraConfirmar: 0, despesas: [] });
      if (chave === "GET /viagens/v-carnaval/grupos") return json(200, [{ id: "g1", nome: "Quem bebe", membros: ["u-ana", "u-bia"] }]);
      if (chave === "POST /viagens/v-carnaval/notas") {
        lidas.push(corpo);
        // Na primeira vez a leitura falha: no site não tem plano B, só o aviso.
        if (++tentativas === 1) return json(503, { erro: "Não deu para ler a nota agora. Vamos abrir a página da Sefaz para buscar os itens.", codigo: "leitura_indisponivel" });
        return json(201, nota());
      }
      if (chave === "GET /viagens/v-carnaval/notas/n1") return json(200, nota());
      if (chave === "POST /viagens/v-carnaval/notas/n1/simular") {
        const partes = new Map<string, number>();
        (corpo.itens as { participantes: string[] }[]).forEach((it, i) => it.participantes.forEach((u) => partes.set(u, (partes.get(u) ?? 0) + itens[i]!.valor / it.participantes.length)));
        return json(200, { itens: itens.map((i) => ({ valor: i.valor })), partes: [...partes].map(([u, valor]) => ({ pessoa: { id: u, nome: nomes[u], saiu: false }, valor })), minhaParte: partes.get("u-ana") ?? 0 });
      }
      if (chave === "POST /viagens/v-carnaval/notas/n1/despesa") {
        lancadas.push(corpo);
        despesaId = "d9";
        return json(201, { despesaId, nota: nota() });
      }
      return rota.fallback();
    });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/c/VJ7K2MPQ");
    await page.getByRole("button", { name: "Entrar na viagem" }).click();
    await page.getByRole("link", { name: "Contas" }).click();
    await page.getByRole("link", { name: "Ler nota fiscal" }).click();

    await page.getByLabel("Link do QR Code ou chave de acesso").fill("3526 1212");
    await page.getByRole("button", { name: "Buscar a nota" }).click();
    await expect(page.getByText("A chave tem 44 números. Faltam 36.")).toBeVisible();
    expect(lidas).toEqual([]);

    await page.getByLabel("Link do QR Code ou chave de acesso").fill(LINK);
    await page.getByRole("button", { name: "Buscar a nota" }).click();
    await expect(page.getByText("Não deu para buscar os itens agora. Tente de novo daqui a pouco ou leia o QR Code pelo app.")).toBeVisible();
    await page.getByRole("button", { name: "Buscar a nota" }).click();

    await expect(page.getByText("MERCADO DA PRAIA LTDA")).toBeVisible();
    await expect(page.getByText("2 itens · 05/12/2026 às 10:22")).toBeVisible();
    expect(lidas).toEqual([{ qrcode: LINK }, { qrcode: LINK }]);
    // Tudo para todos: 109,68 / 2.
    await expect(page.getByText("Sua parte nesta nota").locator("..").getByText("R$ 54,84")).toBeVisible();
    await page.getByLabel("CARVAO 5KG: Só eu").check({ force: true });
    // Cerveja entre as duas (29,94) + carvão só da Ana (49,80).
    await expect(page.getByText("Sua parte nesta nota").locator("..").getByText("R$ 79,74")).toBeVisible();
    await page.getByRole("button", { name: "Lançar nas contas" }).click();
    await expect(page.getByText("Nota nas contas!")).toBeVisible();
    expect(lancadas).toEqual([{ itens: [{ participantes: ["u-bia", "u-ana"] }, { participantes: ["u-ana"] }], pagoPor: "u-ana", descricao: "MERCADO DA PRAIA LTDA", categoria: "mercado" }]);
  });

  test("1.6: cria a votação, vota, encerra e revela o resultado junto", async ({ page }) => {
    const api = await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    const ana = { id: "u-ana", nome: "Ana", voce: true };
    const bia = { id: "u-bia", nome: "Bia", voce: false };
    let criado: Record<string, unknown> | null = null;
    let d: Record<string, unknown> | null = null;
    // Esta simulação só devolve o que a API devolveria; a apuração é da API.
    await page.route(`${API}/**`, (rota) => {
      const req = rota.request();
      const chave = `${req.method()} ${new URL(req.url()).pathname}`;
      const corpo = req.postData() ? JSON.parse(req.postData()!) : {};
      const json = (status: number, dados: unknown) => rota.fulfill({ status, contentType: "application/json", body: JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      if (chave === "GET /viagens/v-carnaval/desafios") return json(200, d ? [d] : []);
      if (chave === "POST /viagens/v-carnaval/desafios") {
        criado = corpo;
        d = {
          id: "d1", ...corpo, prova: null, status: "aberta", reveladoEm: null, reveladoPor: null, criadoPor: ana, criadoEm: "2026-12-06T10:00:00Z",
          opcoes: [bia, ana].map((p) => ({ id: p.id, texto: p.nome, pessoa: p })), membros: 2, votaram: 0, naoVotaram: [bia, ana], meuVoto: null, podeEncerrar: true, podeApagar: true, resultado: null,
        };
        return json(201, d);
      }
      if (chave === "GET /viagens/v-carnaval/desafios/d1") return json(200, d);
      if (chave === "PUT /viagens/v-carnaval/desafios/d1/voto") return json(200, (d = { ...d, meuVoto: corpo.opcaoId, votaram: 1, naoVotaram: [bia] }));
      if (chave === "POST /viagens/v-carnaval/desafios/d1/encerrar") return json(200, (d = { ...d, status: "encerrada", podeEncerrar: false }));
      if (chave === "POST /viagens/v-carnaval/desafios/d1/revelar")
        return json(200, (d = {
          ...d, status: "revelada", reveladoPor: ana,
          resultado: { votos: 1, opcoes: [
            { id: "u-bia", texto: "Bia", pessoa: bia, votos: 1, porcentagem: 100, posicao: 1, vencedor: true, eleitores: null },
            { id: "u-ana", texto: "Ana", pessoa: ana, votos: 0, porcentagem: 0, posicao: 2, vencedor: false, eleitores: null },
          ] },
        }));
      return rota.fallback();
    });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/c/VJ7K2MPQ");
    await page.getByRole("button", { name: "Entrar na viagem" }).click();

    await page.getByRole("link", { name: "Desafios" }).click();
    // Quem é da galera vota, mas não cria.
    await expect(page.getByText("Quem organiza cria os desafios e as votações.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "Criar o primeiro" })).toHaveCount(0);
    api.viagens[0]!.membros.find((m) => m.voce)!.papel = "organizador";
    await page.reload();
    await expect(page.getByText("Nenhum desafio ainda")).toBeVisible();
    await page.getByRole("link", { name: "Criar o primeiro" }).click();
    await page.getByRole("button", { name: "Abrir votação" }).click();
    await expect(page.getByText("Escreva a pergunta.")).toBeVisible();
    await page.getByRole("button", { name: "Usar a ideia: Quem foi o mais proativo?" }).click();
    await page.getByRole("button", { name: "Abrir votação" }).click();

    await expect(page.getByRole("heading", { name: "Quem foi o mais proativo?" })).toBeVisible();
    expect(criado).toEqual({ tipo: "votacao", titulo: "Quem foi o mais proativo?", alvo: "pessoas", opcoes: [], quando: "durante", prova: "grupo", valeFigurinha: true, anonimo: true, encerraEm: null });
    await expect(page.getByText("Falta votar: Bia e você.")).toBeVisible();
    await page.getByRole("radio", { name: "Votar em Bia" }).click({ force: true });
    await expect(page.getByText(/Voto registrado!/)).toBeVisible();

    await page.getByRole("button", { name: "Encerrar votação" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Encerrar" }).click();
    await expect(page.getByRole("heading", { name: "A votação encerrou!" })).toBeVisible();
    await expect(page.getByText("QUEM LEVOU")).toHaveCount(0);
    await page.getByRole("button", { name: "Revelar resultado" }).click();
    await expect(page.getByText("QUEM LEVOU")).toBeVisible();
    await expect(page.getByText("1 voto · 100% · ganhou a figurinha")).toBeVisible();
    await expect(page.getByText("SEU VOTO")).toBeVisible();
    await expect(page.getByRole("link", { name: "Mandar no WhatsApp" })).toHaveAttribute("href", /wa\.me/);
  });

  test("1.7: envia uma foto direto para o armazenamento, curte e apaga", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    // Um JPEG de verdade, feito num canvas, para o site reduzir e mandar.
    await page.goto("/");
    const jpeg = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 48;
      const g = c.getContext("2d")!;
      g.fillStyle = "#ff7a59";
      g.fillRect(0, 0, 64, 48);
      return c.toDataURL("image/jpeg", 0.9);
    });
    const ana = { id: "u-ana", nome: "Ana", voce: true };
    let foto: Record<string, unknown> | null = null;
    let pedido: Record<string, unknown> | null = null;
    const subidos: string[] = [];
    await page.route("https://bucket.teste/**", (rota) => {
      if (rota.request().method() === "GET")
        return rota.fulfill({ status: 200, contentType: "image/jpeg", body: Buffer.from(jpeg.split(",")[1], "base64"), headers: { "access-control-allow-origin": "*", "content-disposition": 'attachment; filename="viajunto-carnaval-2026-12-06_07h00-001.jpg"' } });
      subidos.push(`${rota.request().method()} ${new URL(rota.request().url()).pathname} ${rota.request().headers()["content-type"]}`);
      return rota.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" } });
    });
    await page.route(`${API}/**`, (rota) => {
      const req = rota.request();
      const chave = `${req.method()} ${new URL(req.url()).pathname}`;
      const corpo = req.postData() ? JSON.parse(req.postData()!) : {};
      const json = (status: number, dados: unknown) => rota.fulfill({ status, contentType: "application/json", body: JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      if (chave === "GET /viagens/v-carnaval/fotos") return json(200, { total: foto ? 1 : 0, pessoas: foto ? 1 : 0, fotos: foto ? [foto] : [] });
      if (chave === "POST /viagens/v-carnaval/fotos") {
        pedido = corpo;
        return json(201, { id: "f1", envio: { foto: "https://bucket.teste/f1.jpg", miniatura: "https://bucket.teste/f1-mini.jpg", tipo: "image/jpeg", tamanhoMaximo: { foto: 8_000_000, miniatura: 1_000_000 } } });
      }
      if (chave === "POST /viagens/v-carnaval/fotos/f1/pronta") {
        foto = { id: "f1", url: jpeg, urlGrande: jpeg, largura: corpo.largura ?? 64, altura: 48, tiradaEm: "2026-12-06T10:00:00Z", semHorario: true, legenda: null, autor: ana, curtidas: 0, curti: false, desafio: null, podeApagar: true };
        return json(200, foto);
      }
      if (chave === "GET /viagens/v-carnaval/fotos/baixar") return json(200, { fotos: [{ id: "f1", nome: "viajunto-carnaval-2026-12-06_07h00-001.jpg", url: "https://bucket.teste/baixar/f1.jpg" }] });
      if (chave === "GET /viagens/v-carnaval/fotos/f1") return json(200, foto);
      if (chave === "PUT /viagens/v-carnaval/fotos/f1/curtida") return json(200, (foto = { ...foto, curti: true, curtidas: 1 }));
      if (chave === "DELETE /viagens/v-carnaval/fotos/f1") {
        foto = null;
        return rota.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } });
      }
      return rota.fallback();
    });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/c/VJ7K2MPQ");
    await page.getByRole("button", { name: "Entrar na viagem" }).click();

    await page.getByRole("link", { name: "Galeria" }).click();
    await expect(page.getByText("Nenhuma foto ainda")).toBeVisible();
    await page.getByLabel("Enviar as primeiras").setInputFiles({ name: "praia.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpeg.split(",")[1], "base64") });
    await expect(page.getByText("Foto na galeria!")).toBeVisible();
    expect(pedido).toEqual({ largura: 64, altura: 48, tiradaEm: null, legenda: null, desafioId: null });
    expect(subidos).toEqual(["PUT /f1.jpg image/jpeg", "PUT /f1-mini.jpg image/jpeg"]);
    await expect(page.getByText("1 foto")).toBeVisible();

    // Baixa todas num .zip, com as fotos vindas direto do armazenamento.
    const zip = page.waitForEvent("download");
    await page.getByRole("button", { name: "Baixar todas as fotos" }).click();
    expect((await zip).suggestedFilename()).toBe("viajunto-carnaval.zip");
    await expect(page.getByText("Foto baixada!")).toBeVisible();

    // A miniatura abre a foto no visualizador (decisão 45), com a curtida e o atalho para o resto.
    await page.getByRole("button", { name: "Abrir a foto de Ana" }).click();
    const visualizador = page.getByRole("dialog", { name: "Foto", exact: true });
    await expect(visualizador).toBeVisible();
    await expect(visualizador.getByRole("button", { name: "Próxima foto" })).toHaveCount(0);
    await visualizador.getByRole("link", { name: "Mais opções da foto" }).click();
    await expect(page.getByText("Ana (você)")).toBeVisible();
    const uma = page.waitForEvent("download");
    await page.getByRole("button", { name: "Baixar a foto" }).click();
    expect((await uma).suggestedFilename()).toBe("viajunto-carnaval-2026-12-06_07h00-001.jpg");
    await page.getByRole("button", { name: "Curtir" }).click();
    await expect(page.getByRole("button", { name: "Descurtir" })).toBeVisible();
    await page.getByRole("button", { name: "Apagar a foto" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Apagar" }).click();
    await expect(page.getByText("Nenhuma foto ainda")).toBeVisible();
  });

  test("1.9: abre o álbum da galera, vê a figurinha e baixa o card", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    await page.goto("/");
    // Um PNG de verdade, feito num canvas, no lugar do card que a API gera.
    const png = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 9;
      c.height = 16;
      c.getContext("2d")!.fillRect(0, 0, 9, 16);
      return c.toDataURL("image/png").split(",")[1];
    });
    const ana = { id: "u-ana", nome: "Ana", voce: true };
    let token = "";
    await page.route(`${API}/**`, (rota) => {
      const req = rota.request();
      const url = new URL(req.url());
      const chave = `${req.method()} ${url.pathname}`;
      const cors = { "access-control-allow-origin": "*" };
      if (chave === "GET /viagens/v-carnaval/premiacao")
        return rota.fulfill({
          status: 200,
          contentType: "application/json",
          headers: cors,
          body: JSON.stringify({
            viagem: { id: "v-carnaval", nome: "Carnaval 2027" },
            figurinhas: [{ numero: 1, desafioId: "d1", tipo: "votacao", titulo: "Mais proativo", vencedorId: "u-ana", vencedor: { texto: "Ana", pessoa: ana }, votos: 3, foto: null, ganhouEm: "2027-02-07T12:00:00Z", card: "/viagens/v-carnaval/premiacao/d1/card.png?vencedor=u-ana" }],
            faltam: 1,
          }),
        });
      if (chave === "GET /viagens/v-carnaval/premiacao/d1/card.png") {
        token = req.headers()["authorization"] ?? "";
        return rota.fulfill({ status: 200, contentType: "image/png", headers: cors, body: Buffer.from(png, "base64") });
      }
      return rota.fallback();
    });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/c/VJ7K2MPQ");
    await page.getByRole("button", { name: "Entrar na viagem" }).click();
    await expect(page).toHaveURL(/\/viagens\/v-carnaval/);

    await page.goto("/viagens/v-carnaval/premiacao");
    await expect(page.getByRole("heading", { name: "O álbum da galera" })).toBeVisible();
    await expect(page.getByText("CARNAVAL 2027 · 1 FIGURINHA · FALTA 1")).toBeVisible();
    await page.getByRole("link", { name: "Figurinha #01: Mais proativo, Ana (você) · 3 votos" }).click();
    await expect(page.getByRole("heading", { name: "Você ganhou a figurinha!" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Card da figurinha: Mais proativo, Ana" })).toBeVisible();
    expect(token).toBe("Bearer tok");
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "Baixar a imagem" }).click();
    expect((await download).suggestedFilename()).toBe("figurinha-1.png");
  });

  test("2.0: cadastra o cartão na Pagar.me e compra o Passe Galera no Pix", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    const gratuito = { membros: 5, desafios: 3, fotos: 200, notas: 5, porItem: false, marcaDagua: true };
    const pago = (membros: number) => ({ membros, desafios: null, fotos: 3000, notas: null, porItem: true, marcaDagua: false });
    const cartoes: unknown[] = [];
    let cadastro = false;
    let paga = false;
    let tokenNaApi: unknown = null;
    const compra = () => ({
      id: "c1", viagemId: "v-carnaval", passe: "galera", nome: "Passe Galera", valor: 4990, metodo: "pix", situacao: paga ? "paga" : "aguardando",
      pix: paga ? null : { copiaCola: "00020126pix-teste", expiraEm: "2027-01-01T12:00:00Z" }, cartaoFinal: null, pagaEm: paga ? "2026-12-07T12:00:00Z" : null, criadoEm: "2026-12-07T11:00:00Z",
    });
    // O cartão vai só para a Pagar.me, que devolve o token.
    await page.route("https://api.pagar.me/**", (rota) => {
      const card = JSON.parse(rota.request().postData() ?? "{}").card;
      expect(card).toEqual({ number: "4111111111111111", holder_name: "ANA PAULA", exp_month: 12, exp_year: 30, cvv: "123" });
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "token_abc" }), headers: { "access-control-allow-origin": "*" } });
    });
    await page.route(`${API}/**`, async (rota) => {
      const req = rota.request();
      const chave = `${req.method()} ${new URL(req.url()).pathname}`;
      const corpo = req.postData() ? JSON.parse(req.postData()!) : {};
      const json = (status: number, dados?: unknown) => rota.fulfill({ status, contentType: "application/json", body: dados === undefined ? "" : JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      if (req.method() === "OPTIONS") return rota.fallback();
      if (chave === "GET /planos")
        return json(200, {
          passes: [{ passe: "viagem", nome: "Passe Viagem", valor: 2990, limites: pago(12) }, { passe: "galera", nome: "Passe Galera", valor: 4990, limites: pago(30) }],
          assinaturas: [{ plano: "mensal", nome: "Assinatura mensal", valor: 2490 }, { plano: "anual", nome: "Assinatura anual", valor: 11990 }],
          gratuito: { nome: "Gratuito", limites: gratuito, viagensAtivas: 1 }, chavePublica: "pk_test_x", compraNoApp: true,
        });
      if (chave === "GET /viagens")
        return json(200, [{ id: "v-carnaval", nome: "Carnaval 2027", destino: "Ilhabela, SP", dataIda: "2027-02-06", dataVolta: "2027-02-10", papel: "organizador", convite: { codigo: "VJ7K2MPQ", link: "https://www.viajuntoapp.com.br/c/VJ7K2MPQ" }, membros: [], totalMembros: 2 }]);
      if (chave === "GET /eu/cobranca") return json(200, { cadastro, cartoes: [...cartoes], assinatura: null });
      if (chave === "PUT /eu/cobranca") {
        expect(corpo).toEqual({ cpf: "52998224725", telefone: "11987654321" });
        cadastro = true;
        return json(204);
      }
      if (chave === "POST /eu/cartoes") {
        tokenNaApi = corpo;
        const c = { id: "k1", bandeira: "visa", final: "1111", validade: "12/30", principal: true };
        cartoes.push(c);
        return json(201, c);
      }
      if (chave === "GET /viagens/v-carnaval/plano")
        return json(200, paga
          ? { plano: "galera", nome: "Passe Galera", origem: "passe", limites: pago(30), uso: { membros: 2, desafios: 3, fotos: 0, notas: 0 }, opcoes: [], compraAguardando: null }
          : { plano: "gratuito", nome: "Gratuito", origem: "gratuito", limites: gratuito, uso: { membros: 2, desafios: 3, fotos: 0, notas: 0 }, opcoes: [{ passe: "viagem", nome: "Passe Viagem", valor: 2990, membros: 12 }, { passe: "galera", nome: "Passe Galera", valor: 4990, membros: 30 }], podeAssinar: true, compraAguardando: null });
      if (chave === "POST /viagens/v-carnaval/passes") {
        expect(corpo).toEqual({ passe: "galera", metodo: "pix" });
        return json(201, compra());
      }
      if (chave === "GET /viagens/v-carnaval/passes/c1") return json(200, compra());
      return rota.fallback();
    });

    // Dados de cobrança e cartão, pelo perfil.
    await page.goto("/pagamento");
    await page.getByRole("link", { name: /Dados de cobrança/ }).click();
    await page.getByLabel("CPF").fill("52998224725");
    await expect(page.getByLabel("CPF")).toHaveValue("529.982.247-25");
    await page.getByLabel("Celular com DDD").fill("11987654321");
    await page.getByRole("button", { name: "Salvar dados" }).click();
    // Confirma que salvou: o CPF não volta para a tela, então ela diz que está na Pagar.me.
    await expect(page.getByRole("heading", { name: "Dados salvos!" })).toBeVisible();
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByRole("heading", { name: "Planos e pagamento" })).toBeVisible();
    await expect(page.getByText("CPF e celular na Pagar.me", { exact: false })).toBeVisible();
    await page.getByRole("link", { name: /Dados de cobrança/ }).click();
    await expect(page.getByText("Seus dados já estão salvos na Pagar.me")).toBeVisible();
    await expect(page.getByRole("button", { name: "Atualizar dados" })).toBeVisible();
    await page.getByRole("link", { name: "Planos e pagamento" }).click();
    await page.getByRole("link", { name: "Adicionar cartão" }).click();
    await page.getByLabel("Número do cartão").fill("4111111111111111");
    await page.getByLabel("Nome impresso no cartão").fill("Ana Paula");
    await page.getByLabel("Mês").fill("12");
    await page.getByLabel("Ano").fill("30");
    await page.getByLabel("CVV").fill("123");
    await page.getByRole("button", { name: "Salvar cartão" }).click();
    await expect(page.getByText("Visa •••• 1111")).toBeVisible();
    expect(tokenNaApi).toEqual({ token: "token_abc" });

    // Os quatro planos, e o Passe pede a viagem.
    for (const plano of ["Gratuito, R$ 0", "Passe Viagem, R$ 29,90 por viagem", "Passe Galera, R$ 49,90 por viagem", "Assinatura, R$ 119,90 por ano"])
      await expect(page.getByRole("listitem", { name: plano })).toBeVisible();
    await expect(page.getByText("Ou R$ 24,90 por mês.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Comprar o Passe Galera" }).click();
    await page.getByRole("link", { name: "Passe para Carnaval 2027" }).click();

    // O Passe, no Pix, dentro da viagem, já com o Passe Galera escolhido.
    await expect(page).toHaveURL(/\/viagens\/v-carnaval\/plano\?passe=galera/);
    await expect(page.getByLabel("Desafios e votações: 3 de 3")).toBeVisible();
    // Quem organiza também pode liberar com a Assinatura.
    await expect(page.getByRole("link", { name: /Ou assine e libere todas as suas viagens/ })).toHaveAttribute("href", "/assinatura");
    await page.getByRole("button", { name: "Pagar R$ 49,90 no Pix" }).click();
    await expect(page.getByText("00020126pix-teste")).toBeVisible();
    paga = true;
    await expect(page.getByRole("heading", { name: "Passe Galera liberado!" })).toBeVisible({ timeout: 10_000 });
  });

  test("2.0: cria uma viagem nova para o Passe, com o convite fechado até pagar", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    const gratuito = { membros: 5, desafios: 3, fotos: 200, notas: 5, porItem: false, marcaDagua: true };
    const pago = (membros: number) => ({ membros, desafios: null, fotos: 3000, notas: null, porItem: true, marcaDagua: false });
    let criada: unknown = null;
    const nova = { id: "v-nova", nome: "Réveillon", destino: "Paraty, RJ", dataIda: "2027-12-29", dataVolta: "2028-01-02", papel: "organizador", convite: { codigo: "VJ9X4TRS", link: "https://www.viajuntoapp.com.br/c/VJ9X4TRS" }, membros: [], totalMembros: 1, esperandoPasse: true };
    await page.route(`${API}/**`, async (rota) => {
      const req = rota.request();
      const chave = `${req.method()} ${new URL(req.url()).pathname}`;
      const json = (status: number, dados?: unknown) => rota.fulfill({ status, contentType: "application/json", body: JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      if (req.method() === "OPTIONS") return rota.fallback();
      if (chave === "GET /planos")
        return json(200, {
          passes: [{ passe: "viagem", nome: "Passe Viagem", valor: 2990, limites: pago(12) }, { passe: "galera", nome: "Passe Galera", valor: 4990, limites: pago(30) }],
          assinaturas: [{ plano: "mensal", nome: "Assinatura mensal", valor: 2490 }, { plano: "anual", nome: "Assinatura anual", valor: 11990 }],
          gratuito: { nome: "Gratuito", limites: gratuito, viagensAtivas: 1 }, chavePublica: "pk_test_x", compraNoApp: true,
        });
      if (chave === "GET /viagens") return json(200, [{ id: "v-carnaval", nome: "Carnaval 2027", destino: "Ilhabela, SP", dataIda: "2027-02-06", dataVolta: "2027-02-10", papel: "organizador", totalMembros: 2 }]);
      if (chave === "GET /eu/cobranca") return json(200, { cadastro: true, cartoes: [], assinatura: null });
      if (chave === "POST /viagens") {
        criada = JSON.parse(req.postData() ?? "{}");
        return json(201, nova);
      }
      if (chave === "GET /viagens/v-nova") return json(200, nova);
      if (chave === "GET /viagens/v-nova/plano")
        return json(200, { plano: "gratuito", nome: "Gratuito", origem: "gratuito", limites: gratuito, uso: { membros: 1, desafios: 0, fotos: 0, notas: 0 }, opcoes: [{ passe: "viagem", nome: "Passe Viagem", valor: 2990, membros: 12 }, { passe: "galera", nome: "Passe Galera", valor: 4990, membros: 30 }], podeAssinar: true, esperandoPasse: true, compraAguardando: null });
      return rota.fallback();
    });

    await page.goto("/pagamento");
    await page.getByRole("button", { name: "Comprar o Passe Viagem" }).click();
    await expect(page.getByRole("link", { name: "Passe para Carnaval 2027" })).toBeVisible();
    await page.getByRole("link", { name: "Criar nova viagem" }).click();
    await expect(page).toHaveURL(/\/viagens\/nova\?passe=viagem/);
    await page.getByLabel("Nome da viagem").fill("Réveillon");
    await page.getByLabel("Ida", { exact: true }).fill("2027-12-29");
    await page.getByLabel("Volta").fill("2028-01-02");
    await page.getByRole("button", { name: "Criar e ir para o pagamento" }).click();
    expect(criada).toEqual({ nome: "Réveillon", dataIda: "2027-12-29", dataVolta: "2028-01-02", paraPasse: true });

    // Cai direto no pagamento, já com o Passe Viagem escolhido e o aviso do convite fechado.
    await expect(page).toHaveURL(/\/viagens\/v-nova\/plano\?passe=viagem/);
    await expect(page.getByText("Essa viagem está esperando o Passe")).toBeVisible();
    await expect(page.getByRole("button", { name: "Pagar R$ 29,90 no Pix" })).toBeVisible();
  });

  test("2.0: sem a Pagar.me ligada, os planos avisam que a compra abre em breve", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    const limites = { membros: 5, desafios: 3, fotos: 200, notas: 5, porItem: false, marcaDagua: true };
    await page.route(`${API}/**`, async (rota) => {
      const req = rota.request();
      const chave = `${req.method()} ${new URL(req.url()).pathname}`;
      const json = (dados: unknown) => rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      if (req.method() === "OPTIONS") return rota.fallback();
      if (chave === "GET /planos")
        return json({ passes: [{ passe: "viagem", nome: "Passe Viagem", valor: 2990, limites }], assinaturas: [{ plano: "anual", nome: "Assinatura anual", valor: 11990 }], gratuito: { nome: "Gratuito", limites, viagensAtivas: 1 }, chavePublica: null, compraNoApp: true });
      if (chave === "GET /eu/cobranca") return json({ cadastro: false, cartoes: [], assinatura: null });
      if (chave === "GET /viagens/v-carnaval/plano")
        return json({ plano: "gratuito", nome: "Gratuito", origem: "gratuito", limites, uso: { membros: 2, desafios: 0, fotos: 0, notas: 0 }, opcoes: [{ passe: "viagem", nome: "Passe Viagem", valor: 2990, membros: 12 }], podeAssinar: true, compraAguardando: null });
      return rota.fallback();
    });

    await page.goto("/pagamento");
    await expect(page.getByText("A compra dos planos abre em breve")).toBeVisible();
    await expect(page.getByRole("button", { name: /Comprar o/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Assinar" })).toHaveCount(0);
    await page.goto("/cobranca");
    await expect(page.getByText("A compra dos planos abre em breve")).toBeVisible();
    await expect(page.getByLabel("CPF")).toHaveCount(0);
    await page.goto("/viagens/v-carnaval/plano");
    await expect(page.getByText("A compra dos planos abre em breve")).toBeVisible();
    await expect(page.getByRole("link", { name: /Ou assine/ })).toHaveCount(0);
  });

  test("2.1: cadastra a casa alugada parcelada, marca a parcela e define a locomoção com voo", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    const ana = { usuarioId: "u-ana", nome: "Ana", voce: true };
    let acomodacao: Record<string, unknown> | null = null;
    const pagas = new Set<number>();
    let locomocao: { modo: string | null; meios: string[] } = { modo: null, meios: [] };
    const trechos: Record<string, unknown>[] = [];
    const estadoAcomodacao = () => {
      const a = acomodacao as { aluguelValor: number; aluguelParcelas: number } | null;
      return {
        semAcomodacao: false,
        podeEditar: true,
        acomodacoes: a
          ? [
              {
                ...a,
                id: "a1",
                endereco: "Rua das Flores, 20 - Itaguá, Ubatuba - SP, Brasil",
                lugarId: "casa",
                lat: null,
                lng: null,
                mapa: "https://www.google.com/maps/search/?api=1&query=Rua",
                reservas: null,
                aluguel: {
                  valor: a.aluguelValor,
                  parcelas: a.aluguelParcelas,
                  pessoas: [{ ...ana, cota: a.aluguelValor, quitado: pagas.size === a.aluguelParcelas, parcelas: Array.from({ length: a.aluguelParcelas }, (_, i) => ({ numero: i + 1, valor: a.aluguelValor / a.aluguelParcelas, paga: pagas.has(i + 1) })) }],
                },
              },
            ]
          : [],
      };
    };
    const estadoLocomocao = () => ({ ...locomocao, carros: locomocao.modo === null || locomocao.meios.includes("carro"), podeEditar: true, trechos });
    await page.route(`${API}/**`, async (rota) => {
      const req = rota.request();
      const chave = `${req.method()} ${new URL(req.url()).pathname}`;
      const corpo = req.postData() ? JSON.parse(req.postData()!) : {};
      const json = (status: number, dados?: unknown) => rota.fulfill({ status, contentType: "application/json", body: JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      if (req.method() === "OPTIONS") return rota.fallback();
      if (chave === "GET /viagens/v1/acomodacoes") return json(200, estadoAcomodacao());
      if (chave === "POST /viagens/v1/acomodacoes") {
        expect(corpo).toEqual({
          tipo: "casa_alugada",
          nome: "Casa da praia",
          lugarId: "casa",
          sessao: expect.any(String),
          complemento: null,
          link: "https://www.airbnb.com.br/rooms/1",
          aluguelValor: 300000,
          aluguelParcelas: 3,
          checkIn: { data: null, hora: "14:00", nota: null },
          checkOut: { data: null, hora: null, nota: null },
          wifi: { rede: null, senha: "carnaval27" },
          regras: ["Sem pet"],
          destaques: [],
          contatos: [{ nome: "Marcos", descricao: null, telefone: "(12) 99999-0000" }],
        });
        acomodacao = corpo;
        return json(201, estadoAcomodacao());
      }
      if (chave === "POST /viagens/v1/acomodacoes/a1/pagamentos") {
        expect(corpo).toEqual({ usuarioId: "u-ana", parcela: 1, paga: true });
        pagas.add(1);
        return json(200, estadoAcomodacao());
      }
      if (chave === "GET /viagens/v1/locomocao") return json(200, estadoLocomocao());
      if (chave === "PUT /viagens/v1/locomocao") {
        locomocao = corpo;
        return json(200, estadoLocomocao());
      }
      if (chave === "POST /viagens/v1/trechos") {
        trechos.push({ ...corpo, id: "t1" });
        return json(201, estadoLocomocao());
      }
      return rota.fallback();
    });

    await page.goto("/viagens/nova");
    await page.getByLabel("Nome da viagem").fill("Feriado");
    await page.getByLabel("Ida", { exact: true }).fill("2027-04-18");
    await page.getByLabel("Volta").fill("2027-04-21");
    await page.getByRole("button", { name: "Criar viagem" }).click();
    await page.getByRole("link", { name: "Ir para a viagem" }).click();
    await expect(page.getByText("Falta definir destinos, acomodação e locomoção.")).toBeVisible();

    await page.getByRole("link", { name: /^Acomodação/ }).first().click();
    await page.getByRole("link", { name: "Adicionar acomodação" }).click();
    await page.getByRole("radio", { name: "Casa alugada" }).check({ force: true });
    await page.getByLabel("Nome do lugar").fill("Casa da praia");
    await page.getByRole("combobox", { name: "Endereço" }).fill("Rua das");
    await page.getByRole("option", { name: /Rua das Flores/ }).click();
    await page.getByLabel("Link (opcional)").fill("https://www.airbnb.com.br/rooms/1");
    await page.getByLabel("Valor total do aluguel (R$)").fill("300000");
    await page.getByRole("radio", { name: "Parcelado" }).check({ force: true });
    await page.getByLabel("Em quantas parcelas").fill("3");
    // As informações da acomodação, todas opcionais.
    await page.getByRole("group", { name: "Check-in" }).getByLabel("Hora").fill("14:00");
    await page.getByLabel("Senha").fill("carnaval27");
    await page.getByRole("button", { name: "Adicionar regra" }).click();
    await page.getByRole("textbox", { name: "Regra 1" }).fill("Sem pet");
    await page.getByRole("button", { name: "Adicionar contato" }).click();
    await page.getByLabel("Nome", { exact: true }).fill("Marcos");
    await page.getByLabel("Telefone").fill("(12) 99999-0000");
    await page.getByRole("button", { name: "Salvar", exact: true }).click();

    await expect(page.getByRole("heading", { name: "Casa da praia" })).toBeVisible();
    await expect(page.getByText("Senha: carnaval27")).toBeVisible();
    await expect(page.getByText("Sem pet")).toBeVisible();
    await expect(page.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", "https://wa.me/5512999990000");
    await expect(page.getByText("Aluguel de R$ 3.000,00 em 3 parcelas")).toBeVisible();
    // Decisão 45: o botão mostra só o número; o valor fica no nome para o leitor de tela.
    await expect(page.getByRole("button", { name: "Minha: parcela 1, de R$ 1.000,00, não paga" })).toHaveText("1ª");
    await page.getByRole("button", { name: "Minha: parcela 1, de R$ 1.000,00, não paga" }).click();
    await expect(page.getByRole("button", { name: "Minha: parcela 1, de R$ 1.000,00, paga" })).toHaveAttribute("aria-pressed", "true");

    await page.goto("/viagens/v1/locomocao");
    await page.getByRole("checkbox", { name: /Avião/ }).check({ force: true });
    await page.getByRole("checkbox", { name: /Carro/ }).check({ force: true });
    await page.getByRole("button", { name: "Salvar" }).click();
    expect(locomocao).toEqual({ modo: "definida", meios: ["aviao", "carro"] });
    await expect(page.getByText("Falta o dia e o horário da saída.")).toBeVisible();
    await page.getByRole("link", { name: "Adicionar voo" }).click();
    await page.getByLabel("Descrição (opcional)").fill("Ida");
    await page.getByRole("group", { name: "Saída" }).getByLabel("Dia").fill("2027-04-18");
    await page.getByRole("group", { name: "Saída" }).getByLabel("Horário").fill("08:00");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Ida", { exact: true })).toBeVisible();
    expect(trechos[0]).toMatchObject({ tipo: "aviao", descricao: "Ida", saidaData: "2027-04-18", saidaHora: "08:00", chegadaData: null, link: null });
    await expect(page.getByRole("link", { name: /Carros/ })).toBeVisible();
  });

  test("minhas compras: pede o cancelamento com reembolso dentro dos 7 dias", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    const limites = { membros: 5, desafios: 3, fotos: 200, notas: 5, porItem: false, marcaDagua: true };
    let pedido: unknown = null;
    const viagem = { id: "v-carnaval", nome: "Carnaval 2027" };
    const base = { passe: "viagem", nome: "Passe Viagem", valor: 2990, situacao: "paga", detalhe: null, aviso: null, cancelamento: null, cancelarAte: null, podeCancelar: false, rotulo: "Paga" };
    const compras = () => [
      pedido
        ? { ...base, id: "c1", metodo: "cartao", formaDePagar: "Cartão final 4242", pagaEm: "2026-12-07T12:00:00Z", viagem, rotulo: "Cancelamento pedido", detalhe: "A equipe do Viajunto vai analisar e responder por e-mail.", cancelamento: { situacao: "pedido", motivo: "A viagem foi cancelada", pedidoEm: "2026-12-08T12:00:00Z", decididoEm: null, resposta: null, estorno: null } }
        : { ...base, id: "c1", metodo: "cartao", formaDePagar: "Cartão final 4242", pagaEm: "2026-12-07T12:00:00Z", viagem, podeCancelar: true, cancelarAte: "2026-12-14T12:00:00Z" },
      { ...base, id: "c2", passe: "galera", nome: "Passe Galera", valor: 4990, metodo: "loja", formaDePagar: "App Store", pagaEm: "2026-11-01T12:00:00Z", viagem: { id: "v-praia", nome: "Praia" }, aviso: "Comprado pela App Store: o reembolso é pedido direto na loja." },
    ];
    await page.route(`${API}/**`, async (rota) => {
      const req = rota.request();
      const chave = `${req.method()} ${new URL(req.url()).pathname}`;
      const json = (status: number, dados: unknown) => rota.fulfill({ status, contentType: "application/json", body: JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      if (req.method() === "OPTIONS") return rota.fallback();
      if (chave === "GET /planos") return json(200, { passes: [], assinaturas: [], gratuito: { nome: "Gratuito", limites, viagensAtivas: 1 }, chavePublica: "pk_test_x", compraNoApp: true });
      if (chave === "GET /eu/cobranca") return json(200, { cadastro: true, cartoes: [], assinatura: null });
      if (chave === "GET /eu/compras") return json(200, { prazoDias: 7, compras: compras() });
      if (chave === "POST /eu/compras/c1/cancelamento") {
        pedido = JSON.parse(req.postData() ?? "{}");
        return json(201, compras()[0]);
      }
      return rota.fallback();
    });

    await page.goto("/pagamento");
    await page.getByRole("link", { name: /Minhas compras/ }).click();
    await expect(page.getByRole("heading", { name: "Minhas compras" })).toBeVisible();
    const loja = page.getByRole("listitem", { name: "Passe Galera, R$ 49,90" });
    await expect(loja.getByText("o reembolso é pedido direto na loja", { exact: false })).toBeVisible();
    await expect(loja.getByRole("button", { name: /Pedir cancelamento/ })).toHaveCount(0);

    const cartao = page.getByRole("listitem", { name: "Passe Viagem, R$ 29,90" });
    await expect(cartao.getByText("Cartão final 4242", { exact: false })).toBeVisible();
    await expect(cartao.getByText("Dá para pedir até", { exact: false })).toBeVisible();
    await cartao.getByRole("button", { name: "Pedir cancelamento e reembolso" }).click();
    await page.getByLabel("Quer contar o motivo? (opcional)").fill("A viagem foi cancelada");
    await page.getByRole("button", { name: "Pedir cancelamento" }).click();
    await expect(cartao.getByText("Cancelamento pedido")).toBeVisible();
    await expect(cartao.getByRole("button", { name: /Pedir cancelamento/ })).toHaveCount(0);
    expect(pedido).toEqual({ motivo: "A viagem foi cancelada" });
  });

  test("relatório: no Gratuito mostra os planos; no pago baixa o PDF e o Excel com o nome da API", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    let pago = false;
    const pedidos: string[] = [];
    await page.route(`${API}/viagens/v-carnaval/**`, (rota) => {
      const req = rota.request();
      const url = new URL(req.url());
      const cors = { "access-control-allow-origin": "*", "access-control-expose-headers": "Content-Disposition" };
      if (url.pathname === "/viagens/v-carnaval/contas")
        return rota.fulfill({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify({ total: 0, porPessoa: 0, pessoas: 2, saldo: 0, devo: [], recebo: 0, paraConfirmar: 0, despesas: [] }) });
      if (url.pathname === "/viagens/v-carnaval/relatorio") {
        pedidos.push(`${url.searchParams.get("formato")} ${req.headers()["authorization"]}`);
        if (!pago)
          return rota.fulfill({ status: 409, contentType: "application/json", headers: cors, body: JSON.stringify({ erro: "O relatório em Excel e PDF é dos planos pagos. Com um Passe para a viagem, a galera libera mais.", codigo: "limite_do_plano" }) });
        const formato = url.searchParams.get("formato");
        return rota.fulfill({ status: 200, contentType: formato === "pdf" ? "application/pdf" : "application/octet-stream", body: "%PDF-1.4", headers: { ...cors, "content-disposition": `attachment; filename="viajunto-carnaval-gastos.${formato}"` } });
      }
      return rota.fallback();
    });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/viagens/v-carnaval/contas");
    await page.getByRole("button", { name: "Baixar PDF" }).click();
    await expect(page.getByText("O relatório em Excel e PDF é dos planos pagos.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver planos" })).toBeVisible();

    pago = true;
    const pdf = page.waitForEvent("download");
    await page.getByRole("button", { name: "Baixar PDF" }).click();
    expect((await pdf).suggestedFilename()).toBe("viajunto-carnaval-gastos.pdf");
    const excel = page.waitForEvent("download");
    await page.getByRole("button", { name: "Baixar Excel" }).click();
    expect((await excel).suggestedFilename()).toBe("viajunto-carnaval-gastos.xlsx");
    expect(pedidos).toEqual(["pdf Bearer tok", "pdf Bearer tok", "xlsx Bearer tok"]);
  });

  test("perfil: põe a foto de perfil, cortada em quadrado, e tira", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    await page.goto("/");
    const jpeg = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = 800;
      c.height = 600;
      c.getContext("2d")!.fillRect(0, 0, 800, 600);
      return c.toDataURL("image/jpeg", 0.9).split(",")[1]!;
    });
    const subidos: { tipo: string; tamanho: number }[] = [];
    await page.route("https://bucket.teste/**", async (rota) => {
      const cors = { "access-control-allow-origin": "*" };
      if (rota.request().method() === "PUT") {
        subidos.push({ tipo: rota.request().headers()["content-type"] ?? "", tamanho: rota.request().postDataBuffer()?.length ?? 0 });
        return rota.fulfill({ status: 200, headers: cors });
      }
      return rota.fulfill({ status: 200, contentType: "image/jpeg", body: Buffer.from(jpeg, "base64"), headers: cors });
    });
    let foto: string | null = null;
    const usuario = () => ({ id: "u-ana", email: "ana@exemplo.com", nome: "Ana", notificacoes: true, pix: null, foto });
    await page.route(`${API}/eu/foto**`, (rota) => {
      const req = rota.request();
      const chave = `${req.method()} ${new URL(req.url()).pathname}`;
      const json = (status: number, dados: unknown) => rota.fulfill({ status, contentType: "application/json", body: JSON.stringify(dados), headers: { "access-control-allow-origin": "*" } });
      if (chave === "POST /eu/foto") return json(201, { envio: { foto: "https://bucket.teste/enviar/perfis/u-ana/a.jpg", tipo: "image/jpeg", tamanhoMaximo: 1048576 } });
      if (chave === "POST /eu/foto/pronta") {
        foto = "https://bucket.teste/perfis/u-ana/a.jpg";
        return json(200, usuario());
      }
      if (chave === "DELETE /eu/foto") {
        foto = null;
        return json(200, usuario());
      }
      return rota.fallback();
    });
    await page.addInitScript(() => localStorage.setItem("viajunto.token", "tok"));
    await page.goto("/perfil");
    await page.getByLabel("Pôr uma foto de perfil").setInputFiles({ name: "eu.jpg", mimeType: "image/jpeg", buffer: Buffer.from(jpeg, "base64") });
    // Decisão 45: antes de enviar, a pessoa ajusta o recorte (setas e zoom).
    const recorte = page.getByRole("alertdialog", { name: "Ajuste a sua foto" });
    await expect(recorte.locator("img")).toBeVisible();
    await recorte.getByLabel("Aproximar").click();
    await recorte.getByRole("application").press("ArrowLeft");
    expect(subidos).toHaveLength(0);
    await recorte.getByRole("button", { name: "Usar essa foto" }).click();
    await expect(page.getByLabel("Trocar a foto de perfil")).toBeVisible();
    expect(subidos).toHaveLength(1);
    expect(subidos[0]!.tipo).toBe("image/jpeg");
    await expect(page.getByLabel("Trocar a foto de perfil").locator("img")).toHaveAttribute("src", "https://bucket.teste/perfis/u-ana/a.jpg");
    await page.getByRole("button", { name: "Tirar a foto de perfil" }).click();
    await expect(page.getByLabel("Pôr uma foto de perfil")).toBeVisible();
  });

  test("perfil: muda o nome e sai da conta", async ({ page }) => {
    await simularApi(page, { usuario: { id: "u-ana", email: "ana@exemplo.com", nome: "Ana" } });
    await page.addInitScript(() => {
      if (!sessionStorage.getItem("ja-abriu")) localStorage.setItem("viajunto.token", "tok");
      sessionStorage.setItem("ja-abriu", "1");
    });
    await page.goto("/perfil");
    await expect(page.getByText("ana@exemplo.com")).toBeVisible();
    await page.getByLabel("Nome ou apelido").fill("Aninha");
    await page.getByRole("button", { name: "Salvar nome" }).click();
    await expect(page.getByRole("button", { name: "Nome salvo" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Aninha" })).toBeVisible();

    await page.getByRole("button", { name: "Sair da conta" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect.poll(() => page.evaluate(() => localStorage.getItem("viajunto.token"))).toBeNull();
  });
});

test("sem API, entrar avisa que abre em breve", async ({ page }) => {
  test.skip(!!API, "com VITE_API_URL o login vai para a API");
  await page.goto("/entrar");
  await page.getByLabel("Seu e-mail").fill("ana@exemplo.com");
  await page.getByRole("button", { name: "Receber código" }).click();
  await expect(page.getByText("Essa parte do Viajunto abre em breve.")).toBeVisible();
});
