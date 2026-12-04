import { expect, test, type Page } from "@playwright/test";

// Fluxo da 1.0 no site com a API simulada (dados inventados). Sem VITE_API_URL, só o aviso.
const API = (process.env.VITE_API_URL ?? "").replace(/\/$/, "");

type Usuario = { id: string; email: string; nome: string | null };
type Membro = { id: string; nome: string; papel: "organizador" | "membro"; entrouEm: string; voce: boolean; bloqueado?: boolean };

/** API em memória: o bastante para o caminho feliz e os erros que a tela mostra. */
async function simularApi(page: Page, inicial: { usuario?: Usuario } = {}) {
  let usuario: Usuario | null = inicial.usuario ?? null;
  const denuncias: unknown[] = [];
  const bloqueados = new Map<string, string>();
  const viagens: { id: string; nome: string; destino: string; dataIda: string; dataVolta: string; codigo: string; membros: Membro[] }[] = [];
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
    convite: { codigo: v.codigo, link: `https://www.viajunto.com.br/c/${v.codigo}` },
    membros: v.membros.map((m) => {
      const bloqueado = bloqueados.has(m.id);
      return { ...m, nome: bloqueado ? "Pessoa bloqueada" : m.nome, bloqueado };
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
    if (chave === "PATCH /eu") return json(200, (usuario = { ...usuario, nome: corpo.nome }));
    if (chave === "POST /auth/sair") return json(204);
    if (chave === "GET /viagens")
      return json(200, viagens.map((v) => ({ ...detalhe(v), totalMembros: v.membros.length })));
    if (chave === "POST /viagens") {
      const v = { id: `v${viagens.length + 1}`, ...corpo, codigo: "NOVA2026", membros: [{ id: usuario.id, nome: usuario.nome!, papel: "organizador", entrouEm: "2026-12-03T12:00:00Z", voce: true }] };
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
    const v = viagens.find((x) => caminho.startsWith(`/viagens/${x.id}`));
    if (v && chave === `GET /viagens/${v.id}`) return json(200, detalhe(v));
    if (v && chave === `PATCH /viagens/${v.id}`) {
      Object.assign(v, corpo);
      return json(200, detalhe(v));
    }
    return json(404, { erro: "Não achei.", codigo: "nao_encontrado" });
  });
  return { denuncias };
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
    await page.getByLabel("Destino").fill("Trancoso, BA");
    await page.getByLabel("Ida").fill("2027-01-03");
    await page.getByLabel("Volta").fill("2026-12-29");
    await page.getByRole("button", { name: "Criar viagem" }).click();
    await expect(page.getByText("A volta precisa ser no mesmo dia da ida ou depois.")).toBeVisible();
    await page.getByLabel("Ida").fill("2026-12-29");
    await page.getByLabel("Volta").fill("2027-01-03");
    await page.getByRole("button", { name: "Criar viagem" }).click();

    await expect(page.getByRole("heading", { name: "Viagem criada!" })).toBeVisible();
    await expect(page.getByText("NOVA-2026")).toBeVisible();
    await page.getByRole("link", { name: "Ir para a viagem" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Réveillon da turma" })).toBeVisible();
    await expect(page.getByText("Organiza a viagem")).toBeVisible();

    // A sessão fica salva: recarregar continua logado.
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Réveillon da turma" })).toBeVisible();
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
