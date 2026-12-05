import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

async function montar(apiUrl: string) {
  vi.resetModules();
  vi.stubEnv("VITE_API_URL", apiUrl);
  const { FormContato } = await import("@/features/contato");
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <FormContato />
    </QueryClientProvider>,
  );
}

async function preencher() {
  await userEvent.type(screen.getByLabelText("Nome"), "Bia");
  await userEvent.type(screen.getByLabelText("E-mail"), " bia@exemplo.com ");
  await userEvent.type(screen.getByLabelText("Mensagem"), "Vocês fazem parceria com pousadas?");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("FormContato", () => {
  it("valida antes de enviar", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await montar("https://api.exemplo.com");
    await userEvent.click(screen.getByRole("button", { name: "Enviar mensagem" }));
    expect(await screen.findByText("Diga seu nome.")).toBeInTheDocument();
    expect(screen.getByText("Informe seu e-mail.")).toBeInTheDocument();
    expect(screen.getByText("Conta um pouco mais: pelo menos 10 letras.")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("envia com o assunto escolhido e mostra a confirmação", async () => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => resposta({ enviado: true }, 201));
    vi.stubGlobal("fetch", fetch);
    await montar("https://api.exemplo.com");
    await preencher();
    await userEvent.click(screen.getByRole("radio", { name: "Parceria" }));
    await userEvent.click(screen.getByRole("button", { name: "Enviar mensagem" }));
    expect(await screen.findByText("Mensagem enviada!")).toBeInTheDocument();
    expect(JSON.parse(String(fetch.mock.calls[0]![1]!.body))).toEqual({
      nome: "Bia",
      email: "bia@exemplo.com",
      assunto: "parceria",
      mensagem: "Vocês fazem parceria com pousadas?",
      site: "",
    });
  });

  it("mostra o erro da API e mantém o que foi digitado", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => resposta({ erro: "Muitas tentativas. Espere um pouco e tente de novo.", codigo: "muitas_tentativas" }, 429)));
    await montar("https://api.exemplo.com");
    await preencher();
    await userEvent.click(screen.getByRole("button", { name: "Enviar mensagem" }));
    expect(await screen.findByText("Muitas tentativas. Espere um pouco e tente de novo.")).toBeInTheDocument();
    expect(screen.getByLabelText("Nome")).toHaveValue("Bia");
  });

  it("sem API configurada, avisa e passa o e-mail de contato", async () => {
    await montar("");
    await preencher();
    await userEvent.click(screen.getByRole("button", { name: "Enviar mensagem" }));
    expect(await screen.findByText(/O formulário abre em breve. Até lá, escreva para/)).toBeInTheDocument();
  });
});
