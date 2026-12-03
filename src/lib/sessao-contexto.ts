// Contexto da sessão e o hook, separados do provider (lib/sessao.tsx) para o fast refresh.
import { createContext, useContext } from "react";
import { armazenamento } from "./armazenamento";
import type { Sessao, Usuario } from "./tipos";

/** `carregando` até conferir o token salvo na API (e também no prerender, sem navegador). */
export type Estado = "carregando" | "pronto" | "sem_conexao";

export type ContextoSessao = {
  estado: Estado;
  usuario: Usuario | null;
  /** Grava o token e o usuário depois do código certo. */
  concluirLogin: (sessao: Sessao) => void;
  atualizarUsuario: (usuario: Usuario) => void;
  sair: () => Promise<void>;
  /** Depois de excluir a conta: limpa tudo sem chamar a API. */
  esquecer: () => void;
  tentarDeNovo: () => void;
};

export const Contexto = createContext<ContextoSessao | null>(null);

export function useSessao() {
  const c = useContext(Contexto);
  if (!c) throw new Error("useSessao fora do SessaoProvider");
  return c;
}

export type Destino = { to: "/nome" } | { to: "/viagens" } | { to: "/c/$codigo"; params: { codigo: string } };

/**
 * Para onde ir depois de entrar ou de informar o nome: o convite aberto antes do login, ou
 * as viagens. Sem nome, sempre `/nome` primeiro.
 */
export function destinoDepoisDoLogin(usuario: Usuario): Destino {
  if (!usuario.nome) return { to: "/nome" };
  const convite = armazenamento.lerConvitePendente();
  // Sem efeito colateral (roda durante a renderização): quem apaga o convite pendente é a
  // própria página /c/$codigo, ao abrir.
  return convite ? { to: "/c/$codigo", params: { codigo: convite } } : { to: "/viagens" };
}
