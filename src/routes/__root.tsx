import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Link, Outlet } from "@tanstack/react-router";
import { Cabecalho, Pagina, Rodape } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { SessaoProvider } from "@/lib/sessao";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Raiz,
  notFoundComponent: () => (
    <Pagina>
      <p className="rotulo mb-3 text-link">404</p>
      <h1 className="font-display mb-4 text-5xl">Essa página se perdeu na estrada.</h1>
      <p className="mb-8 text-lg text-texto-2">O link pode estar errado ou a página saiu do roteiro.</p>
      <Button asChild>
        <Link to="/">Voltar para o início</Link>
      </Button>
    </Pagina>
  ),
});

function Raiz() {
  return (
    <SessaoProvider>
      <div className="flex min-h-dvh flex-col overflow-x-clip">
        <Cabecalho />
        <div className="flex-1">
          <Outlet />
        </div>
        <Rodape />
      </div>
    </SessaoProvider>
  );
}
