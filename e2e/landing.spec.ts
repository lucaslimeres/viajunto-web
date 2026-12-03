import { expect, test } from "@playwright/test";

test("landing mostra as seções e cabe na tela sem rolagem lateral", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "A viagem do grupo, num lugar só." })).toBeVisible();
  for (const titulo of ["Tudo que a viagem precisa", "Como funciona", "Planos", "Sua próxima viagem começa aqui."]) {
    await expect(page.getByRole("heading", { level: 2, name: titulo })).toBeAttached();
  }
  await expect(page.getByText("R$ 49,90")).toBeAttached();
  const larguras = await page.evaluate(() => ({ pagina: document.documentElement.scrollWidth, tela: window.innerWidth }));
  expect(larguras.pagina).toBeLessThanOrEqual(larguras.tela);
});

test("o botão principal leva até a lista de espera", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Criar minha viagem grátis/ }).click();
  await expect(page).toHaveURL(/#lista$/);
  await expect(page.getByLabel("Seu e-mail")).toBeInViewport();
});

test("lista de espera envia o e-mail (API simulada)", async ({ page }) => {
  test.skip(!process.env.VITE_API_URL, "sem VITE_API_URL o formulário só avisa que abre em breve");
  await page.route("**/lista-de-espera", (rota) => rota.fulfill({ status: 201, json: { inscrito: true } }));
  await page.goto("/#lista");
  await page.getByLabel("Seu e-mail").fill("bia@exemplo.com");
  await page.getByRole("button", { name: "Quero testar" }).click();
  await expect(page.getByText("Pronto! Avisamos você quando abrir.")).toBeVisible();
});

test("sem API, a lista de espera avisa que abre em breve", async ({ page }) => {
  test.skip(!!process.env.VITE_API_URL, "com VITE_API_URL o envio vai para a API");
  await page.goto("/#lista");
  await page.getByLabel("Seu e-mail").fill("bia@exemplo.com");
  await page.getByRole("button", { name: "Quero testar" }).click();
  await expect(page.getByText(/A lista de espera abre em breve/)).toBeVisible();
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
