import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

async function montar(apiUrl: string) {
  vi.resetModules();
  vi.stubEnv("VITE_API_URL", apiUrl);
  const { FormListaDeEspera } = await import("@/features/lista-de-espera");
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <FormListaDeEspera />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("FormListaDeEspera", () => {
  it("valida o e-mail antes de enviar", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await montar("https://api.exemplo.com");
    await userEvent.click(screen.getByRole("button", { name: "Quero testar" }));
    expect(await screen.findByText("Informe seu e-mail.")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Seu e-mail"), "bia@");
    await userEvent.click(screen.getByRole("button", { name: "Quero testar" }));
    expect(await screen.findByText("Esse e-mail não parece certo.")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("envia com o campo oculto vazio e mostra a confirmação", async () => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => resposta({ inscrito: true }, 201));
    vi.stubGlobal("fetch", fetch);
    await montar("https://api.exemplo.com");
    await userEvent.type(screen.getByLabelText("Seu e-mail"), "  bia@exemplo.com ");
    await userEvent.click(screen.getByRole("button", { name: "Quero testar" }));
    expect(await screen.findByText("Pronto! Avisamos você quando abrir.")).toBeInTheDocument();
    expect(JSON.parse(String(fetch.mock.calls[0]![1]!.body))).toEqual({ email: "bia@exemplo.com", origem: "landing", site: "" });
  });

  it("mostra o erro da API e mantém o que foi digitado", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => resposta({ erro: "Muitas tentativas. Espere um pouco.", codigo: "muitas_tentativas" }, 429)));
    await montar("https://api.exemplo.com");
    await userEvent.type(screen.getByLabelText("Seu e-mail"), "bia@exemplo.com");
    await userEvent.click(screen.getByRole("button", { name: "Quero testar" }));
    expect(await screen.findByText("Muitas tentativas. Espere um pouco.")).toBeInTheDocument();
    expect(screen.getByLabelText("Seu e-mail")).toHaveValue("bia@exemplo.com");
  });

  it("sem API configurada, avisa que a lista abre em breve", async () => {
    await montar("");
    await userEvent.type(screen.getByLabelText("Seu e-mail"), "bia@exemplo.com");
    await userEvent.click(screen.getByRole("button", { name: "Quero testar" }));
    expect(await screen.findByText(/A lista de espera abre em breve/)).toBeInTheDocument();
  });
});
