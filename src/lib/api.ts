import { config } from "./config";
import type { PedidoListaDeEspera, RespostaListaDeEspera } from "./tipos";

/** Error coming from the API: `{ erro, codigo }` with a pt-BR message ready for the UI. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly codigo: string | null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Message to show for any error: the API's pt-BR text, or a fallback. */
export function mensagemErro(erro: unknown, padrao = "Algo deu errado. Tente de novo."): string {
  return erro instanceof ApiError ? erro.message : padrao;
}

interface Opcoes {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
}

export async function request<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  if (!config.apiUrl) {
    throw new ApiError(0, "Essa parte do Viajunto abre em breve.", "api_indisponivel");
  }
  const headers: Record<string, string> = {};
  if (opcoes.body !== undefined) headers["Content-Type"] = "application/json";

  let resposta: Response;
  try {
    resposta = await fetch(`${config.apiUrl}${caminho}`, {
      method: opcoes.method ?? "GET",
      headers,
      body: opcoes.body !== undefined ? JSON.stringify(opcoes.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Sem conexão com o servidor. Confira sua internet e tente de novo.", "sem_conexao");
  }

  const corpo = resposta.status === 204 ? null : await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const mensagem = (corpo as { erro?: string } | null)?.erro ?? "Algo deu errado. Tente de novo.";
    throw new ApiError(resposta.status, mensagem, (corpo as { codigo?: string } | null)?.codigo ?? null);
  }
  return corpo as T;
}

export const api = {
  /** Waitlist from the landing ("Quero testar"). */
  entrarNaListaDeEspera: (dados: PedidoListaDeEspera) =>
    request<RespostaListaDeEspera>("/lista-de-espera", { method: "POST", body: dados }),
};
