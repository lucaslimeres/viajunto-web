// Contracts with viajunto-api (not built yet). Keep in sync with docs/repositorios.md
// in viajunto-contexto ("API pendente").

/** POST /lista-de-espera */
export interface PedidoListaDeEspera {
  email: string;
  /** Where the sign-up came from, e.g. "landing". */
  origem: string;
  /** Hidden honeypot field: bots fill it, people don't. */
  site?: string;
}

/** 201 — the same e-mail twice also answers 201. */
export interface RespostaListaDeEspera {
  inscrito: true;
}
