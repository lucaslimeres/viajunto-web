import { afterEach, describe, expect, it, vi } from "vitest";

const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

async function carregarApi(apiUrl: string) {
  vi.resetModules();
  vi.stubEnv("VITE_API_URL", apiUrl);
  return import("@/lib/api");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("api", () => {
  it("sem VITE_API_URL não chama a rede e avisa que abre em breve", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { api, ApiError } = await carregarApi("");
    const erro = await api.entrarNaListaDeEspera({ email: "a@b.com", origem: "landing" }).catch((e) => e);
    expect(erro).toBeInstanceOf(ApiError);
    expect(erro.codigo).toBe("api_indisponivel");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("envia POST /lista-de-espera em JSON para a URL configurada (sem barra no fim)", async () => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => resposta({ inscrito: true }, 201));
    vi.stubGlobal("fetch", fetch);
    const { api } = await carregarApi("https://api.exemplo.com/");
    await expect(api.entrarNaListaDeEspera({ email: "a@b.com", origem: "landing", site: "" })).resolves.toEqual({ inscrito: true });
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe("https://api.exemplo.com/lista-de-espera");
    expect(init!.method).toBe("POST");
    expect(JSON.parse(String(init!.body))).toEqual({ email: "a@b.com", origem: "landing", site: "" });
  });

  it("transforma { erro, codigo } da API em ApiError com a mensagem pronta", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => resposta({ erro: "Muitas tentativas.", codigo: "muitas_tentativas" }, 429)));
    const { api, ApiError } = await carregarApi("https://api.exemplo.com");
    const erro = await api.entrarNaListaDeEspera({ email: "a@b.com", origem: "landing" }).catch((e) => e);
    expect(erro).toBeInstanceOf(ApiError);
    expect(erro).toMatchObject({ status: 429, message: "Muitas tentativas.", codigo: "muitas_tentativas" });
  });

  it("falha de rede vira sem_conexao", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    const { api } = await carregarApi("https://api.exemplo.com");
    await expect(api.entrarNaListaDeEspera({ email: "a@b.com", origem: "landing" })).rejects.toMatchObject({ codigo: "sem_conexao" });
  });
});

describe("api com sessão", () => {
  it("manda o token da sessão e avisa quando a API recusa (401)", async () => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => resposta({ erro: "Entre de novo.", codigo: "nao_autenticado" }, 401));
    vi.stubGlobal("fetch", fetch);
    const { api, configurarAuth } = await carregarApi("https://api.exemplo.com");
    const expirou = vi.fn();
    configurarAuth(() => "tok", expirou);
    await expect(api.viagens()).rejects.toThrow("Entre de novo.");
    expect((fetch.mock.calls[0]![1]!.headers as Record<string, string>).Authorization).toBe("Bearer tok");
    expect(expirou).toHaveBeenCalledOnce();
  });

  it("a prévia do convite é pública: vai sem token", async () => {
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => resposta({ codigo: "VJ7K2MPQ" }));
    vi.stubGlobal("fetch", fetch);
    const { api, configurarAuth } = await carregarApi("https://api.exemplo.com");
    configurarAuth(() => "tok", () => {});
    await api.previaConvite("VJ7K2MPQ");
    expect(fetch.mock.calls[0]![0]).toBe("https://api.exemplo.com/convites/VJ7K2MPQ");
    expect((fetch.mock.calls[0]![1]!.headers as Record<string, string>).Authorization).toBeUndefined();
  });
});
