const env = import.meta.env;

/**
 * A URL da API como veio da variável, sem a barra do fim. Sem `http://` ou `https://`, o
 * navegador trataria o endereço como um caminho do próprio site (e a chamada daria 405 no
 * Vercel), então o `https://` entra sozinho.
 */
export function normalizarApiUrl(valor: string | undefined): string | null {
  const url = valor?.trim().replace(/\/+$/, "");
  if (!url) return null;
  return /^https?:\/\//i.test(url) ? url : `https://${url.replace(/^\/+/, "")}`;
}

export const config = {
  /**
   * URL da viajunto-api. Sem VITE_API_URL o site funciona: as chamadas falham com
   * `api_indisponivel` e a tela diz que a função abre em breve.
   */
  apiUrl: normalizarApiUrl(env.VITE_API_URL as string | undefined),
};
