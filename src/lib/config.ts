const env = import.meta.env;

export const config = {
  /**
   * viajunto-api is not built yet. Without VITE_API_URL the site still works: calls that
   * need the API fail with `api_indisponivel` and the UI says the feature opens soon.
   */
  apiUrl: (env.VITE_API_URL as string | undefined)?.trim().replace(/\/$/, "") || null,
};
