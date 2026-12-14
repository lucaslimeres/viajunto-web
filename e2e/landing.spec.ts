import { expect, test } from "@playwright/test";

test("landing mostra as seções e cabe na tela sem rolagem lateral", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "A viagem da galera num app só." })).toBeVisible();
  for (const titulo of ["Tudo que a galera precisa para viajar junto de verdade", "Como funciona", "Funções", "Planos", "Dúvidas", "Fale com a gente"]) {
    await expect(page.getByRole("heading", { level: 2, name: titulo })).toBeAttached();
  }
  await expect(page.getByText("R$ 49,90")).toBeAttached();
  const larguras = await page.evaluate(() => ({ pagina: document.documentElement.scrollWidth, tela: window.innerWidth }));
  expect(larguras.pagina).toBeLessThanOrEqual(larguras.tela);
});

test("usar no navegador leva ao login, e as lojas abrem o app", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Baixar na App Store" }).first()).toHaveAttribute("href", "https://apps.apple.com/app/id6842515503");
  await expect(page.getByRole("link", { name: "Baixar no Google Play" }).first()).toHaveAttribute("href", /details\?id=br\.com\.uben\.viajunto$/);
  await page.getByRole("link", { name: "Usar no navegador" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
});

test("a landing mostra só o que o app já tem (identidade 2.2)", async ({ page }) => {
  await page.goto("/");
  // Selo "Em breve" só volta quando um recurso de conteudo.ts levar `emBreve`.
  await expect(page.getByText(/em breve/i)).toHaveCount(0);
  for (const titulo of ["Lê a nota fiscal pelo QR Code", "Desafios e votações", "Álbum de figurinhas", "Locomoção sem confusão", "Funciona sem internet"]) {
    await expect(page.getByRole("heading", { level: 3, name: titulo }).first()).toBeAttached();
  }
});

test("as dúvidas abrem ao tocar", async ({ page }) => {
  await page.goto("/#duvidas");
  const resposta = page.getByText(/Ele mostra quem deve quanto para quem/);
  await expect(resposta).toBeHidden();
  await page.getByText("O Viajunto mexe no meu dinheiro?").click();
  await expect(resposta).toBeVisible();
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
    await expect(page.getByRole("link", { name: "contato@viajuntoapp.com.br" }).first()).toBeVisible();
    const larguras = await page.evaluate(() => ({ pagina: document.documentElement.scrollWidth, tela: window.innerWidth }));
    expect(larguras.pagina).toBeLessThanOrEqual(larguras.tela);
  }
});

test("o rodapé leva às páginas institucionais", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Institucional" }).getByRole("link", { name: "Privacidade" }).click();
  await expect(page).toHaveURL(/\/privacidade$/);
});
