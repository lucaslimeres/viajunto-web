// Sessão e convite pendente no navegador. O localStorage pode falhar (aba anônima,
// bloqueio de cookies): aí a sessão vale só enquanto a aba estiver aberta.
const CHAVES = { token: "viajunto.token", convitePendente: "viajunto.convite-pendente" } as const;

function ler(chave: string): string | null {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}

function gravar(chave: string, valor: string | null) {
  try {
    if (valor === null) localStorage.removeItem(chave);
    else localStorage.setItem(chave, valor);
  } catch {
    // Sem armazenamento: segue só na memória.
  }
}

export const armazenamento = {
  lerToken: () => ler(CHAVES.token),
  gravarToken: (token: string | null) => gravar(CHAVES.token, token),
  /** Convite aberto antes do login: depois de entrar, o site volta para ele. */
  lerConvitePendente: () => ler(CHAVES.convitePendente),
  gravarConvitePendente: (codigo: string | null) => gravar(CHAVES.convitePendente, codigo),
};
