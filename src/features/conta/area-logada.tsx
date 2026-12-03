import { Navigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { useSessao } from "@/lib/sessao-contexto";

/**
 * Guarda das telas que precisam de conta: sem sessão vai para /entrar, sem nome para /nome.
 * Mesma regra do `rotaPermitida` do app.
 */
export function AreaLogada({ children }: { children: ReactNode }) {
  const { estado, usuario, tentarDeNovo } = useSessao();
  if (estado === "carregando") return <Carregando />;
  if (estado === "sem_conexao")
    return (
      <Pagina>
        <Aviso>Sem conexão com o servidor. Confira sua internet e tente de novo.</Aviso>
        <Button className="mt-6" variant="grafite" onClick={tentarDeNovo}>
          Tentar de novo
        </Button>
      </Pagina>
    );
  if (!usuario) return <Navigate to="/entrar" replace />;
  if (!usuario.nome) return <Navigate to="/nome" replace />;
  return <>{children}</>;
}
