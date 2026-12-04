// Contratos com a viajunto-api. Iguais aos do viajunto-mobile (src/lib/tipos.ts) e ao
// README da API; a lista de espera ainda não existe na API.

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

// ---- Versão 1.0: conta, viagem e convite ----

export type Usuario = { id: string; email: string; nome: string | null };

/** POST /auth/entrar */
export type Sessao = { token: string; usuario: Usuario; novo: boolean };

export type Papel = "organizador" | "membro";

export type DadosViagem = { nome: string; destino: string; dataIda: string; dataVolta: string };

/** GET /viagens */
export type ViagemResumo = DadosViagem & { id: string; papel: Papel; totalMembros: number };

/** Quem você bloqueou vem com `bloqueado: true` e o nome "Pessoa bloqueada". */
export type Membro = { id: string; nome: string; papel: Papel; entrouEm: string; voce: boolean; bloqueado: boolean };

export type Convite = { codigo: string; link: string };

/** GET /viagens/:id */
export type Viagem = DadosViagem & { id: string; papel: Papel; convite: Convite; membros: Membro[] };

/** GET /convites/:codigo (público) */
export type PreviaConvite = { codigo: string; viagem: DadosViagem; organizador: string | null; totalMembros: number };

/** POST /convites/:codigo/entrar */
export type EntradaConvite = { viagemId: string; jaEraMembro: boolean };

export type Motivo = "ofensivo" | "assedio" | "golpe" | "sexual" | "outro";

/** Viagem: pelo `viagemId` (sendo membro) ou pelo `codigo` do convite. Pessoa: `viagemId` + `usuarioId`. */
export type NovaDenuncia = { alvo: "viagem" | "membro"; viagemId?: string; codigo?: string; usuarioId?: string; motivo: Motivo; detalhe?: string };

export type PessoaBloqueada = { id: string; nome: string };
