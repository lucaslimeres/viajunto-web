const env = import.meta.env;

export const config = {
  /**
   * URL da viajunto-api. Sem VITE_API_URL o site funciona: as chamadas falham com
   * `api_indisponivel` e a tela diz que a função abre em breve.
   */
  apiUrl: (env.VITE_API_URL as string | undefined)?.trim().replace(/\/$/, "") || null,
};
