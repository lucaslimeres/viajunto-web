import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, ApiError, configurarAuth } from "./api";
import { armazenamento } from "./armazenamento";
import { Contexto, type ContextoSessao, type Estado } from "./sessao-contexto";
import type { Usuario } from "./tipos";

export function SessaoProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const token = useRef<string | null>(null);
  const [estado, setEstado] = useState<Estado>("carregando");
  const [usuario, setUsuario] = useState<Usuario | null>(null);

  const esquecer = useCallback(() => {
    token.current = null;
    armazenamento.gravarToken(null);
    setUsuario(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => configurarAuth(() => token.current, esquecer), [esquecer]);

  /** Confere o token salvo. Não mexe no estado: quem chama aplica o resultado. */
  const verificar = useCallback(async (): Promise<{ estado: Estado; usuario: Usuario | null; token: string | null }> => {
    const salvo = armazenamento.lerToken();
    if (!salvo) return { estado: "pronto", usuario: null, token: null };
    try {
      return { estado: "pronto", usuario: await api.eu(salvo), token: salvo };
    } catch (erro) {
      if (erro instanceof ApiError && (erro.status === 401 || erro.codigo === "api_indisponivel")) {
        armazenamento.gravarToken(null);
        return { estado: "pronto", usuario: null, token: null };
      }
      return { estado: "sem_conexao", usuario: null, token: null };
    }
  }, []);

  const carregar = useCallback(
    () =>
      verificar().then((r) => {
        token.current = r.token;
        setUsuario(r.usuario);
        setEstado(r.estado);
      }),
    [verificar],
  );

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const valor = useMemo<ContextoSessao>(
    () => ({
      estado,
      usuario,
      concluirLogin: (s) => {
        token.current = s.token;
        armazenamento.gravarToken(s.token);
        setUsuario(s.usuario);
        setEstado("pronto");
      },
      // O PATCH de /eu não traz o `admin`: mantém o que já se sabia.
      atualizarUsuario: (u) => setUsuario((antes) => (antes && antes.id === u.id ? { ...antes, ...u } : u)),
      sair: async () => {
        await api.sair().catch(() => null);
        esquecer();
      },
      esquecer,
      tentarDeNovo: () => {
        setEstado("carregando");
        void carregar();
      },
    }),
    [estado, usuario, esquecer, carregar],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
