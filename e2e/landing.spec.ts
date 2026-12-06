import { expect, test } from "@playwright/test";

test("landing mostra as seções e cabe na tela sem rolagem lateral", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "A viagem do grupo, num lugar só." })).toBeVisible();
  for (const titulo of ["Tudo que a viagem precisa", "Como funciona", "Planos", "Fale com a gente"]) {
    await expect(page.getByRole("heading", { level: 2, name: titulo })).toBeAttached();
  }
  await expect(page.getByText("R$ 49,90")).toBeAttached();
  const larguras = await page.evaluate(() => ({ pagina: document.documentElement.scrollWidth, tela: window.innerWidth }));
  expect(larguras.pagina).toBeLessThanOrEqual(larguras.tela);
});

test("o botão principal leva ao login", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Criar minha viagem grátis/ }).click();
  await expect(page).toHaveURL(/\/entrar$/);
});

test("o que ainda não está no app aparece com o selo Em breve", async ({ page }) => {
  await page.goto("/");
  const recurso = (titulo: string) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { level: 3, name: titulo }) });
  // A 1.7 trouxe a galeria: falta só o vídeo com IA (2.1).
  await expect(recurso("Galeria e vídeo com IA").getByText("Vídeo em breve")).toBeVisible();
  // A 1.6 trouxe desafios e votações: falta só a premiação (1.9).
  await expect(recurso("Desafios e votações").getByText("Premiação em breve")).toBeVisible();
  // A 1.4 trouxe carros e compras: a organização saiu do Em breve.
  await expect(recurso("Organização da viagem").getByText(/em breve/i)).toHaveCount(0);
  await expect(recurso("Acerto via Pix").getByText(/em breve/i)).toHaveCount(0);
  await expect(recurso("Contas sem briga").getByText(/em breve/i)).toHaveCount(0);
  // A 1.5 trouxe a leitura da nota fiscal.
  await expect(recurso("Lê a nota fiscal").getByText(/em breve/i)).toHaveCount(0);
});

test("o formulário de contato envia a mensagem (API simulada)", async ({ page }) => {
  test.skip(!process.env.VITE_API_URL, "sem VITE_API_URL o formulário só avisa que abre em breve");
  let corpo: unknown;
  await page.route("**/contato", (rota) => {
    corpo = rota.request().postDataJSON();
    return rota.fulfill({ status: 201, json: { enviado: true }, headers: { "access-control-allow-origin": "*" } });
  });
  await page.goto("/#contato");
  await page.getByLabel("Nome").fill("Bia");
  await page.getByLabel("E-mail").fill("bia@exemplo.com");
  await page.getByText("Parceria", { exact: true }).click();
  await page.getByLabel("Mensagem").fill("Tenho uma pousada em Ilhabela e quero conversar.");
  await page.getByRole("button", { name: "Enviar mensagem" }).click();
  await expect(page.getByText("Mensagem enviada!")).toBeVisible();
  expect(corpo).toEqual({ nome: "Bia", email: "bia@exemplo.com", assunto: "parceria", mensagem: "Tenho uma pousada em Ilhabela e quero conversar.", site: "" });
});

test("sem API, o formulário de contato avisa e mostra o e-mail", async ({ page }) => {
  test.skip(!!process.env.VITE_API_URL, "com VITE_API_URL o envio vai para a API");
  await page.goto("/#contato");
  await page.getByLabel("Nome").fill("Bia");
  await page.getByLabel("E-mail").fill("bia@exemplo.com");
  await page.getByLabel("Mensagem").fill("Funciona no iPhone e no Android?");
  await page.getByRole("button", { name: "Enviar mensagem" }).click();
  await expect(page.getByText(/O formulário abre em breve/)).toBeVisible();
});

test("páginas das lojas: privacidade, termos, exclusão de conta e suporte", async ({ page }) => {
  for (const [caminho, titulo] of [
    ["/privacidade", "Política de privacidade"],
    ["/termos", "Termos de uso"],
    ["/excluir-conta", "Excluir a sua conta"],
    ["/suporte", "Como podemos ajudar?"],
  ]) {
    await page.goto(caminho);
    await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();
    await expect(page.getByRole("link", { name: "contato@viajunto.com.br" }).first()).toBeVisible();
    const larguras = await page.evaluate(() => ({ pagina: document.documentElement.scrollWidth, tela: window.innerWidth }));
    expect(larguras.pagina).toBeLessThanOrEqual(larguras.tela);
  }
});

test("o rodapé leva às páginas institucionais", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Institucional" }).getByRole("link", { name: "Privacidade" }).click();
  await expect(page).toHaveURL(/\/privacidade$/);
});
