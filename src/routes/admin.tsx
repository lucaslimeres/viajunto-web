import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { LayoutDashboard, Map, PlugZap, ShieldCheck, Undo2, Wallet } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { mensagemErro } from "@/lib/api";
import { useEuAdmin } from "@/lib/consultas";

/**
 * Painel administrativo, só para a equipe (`admin` em `GET /eu`). Fica só no site: o app não tem.
 * A API confere de novo em toda rota `/admin`, então esconder a tela é só conforto.
 */
export const Route = createFileRoute("/admin")({
  component: () => (
    <AreaLogada>
      <Painel />
    </AreaLogada>
  ),
});

const SECOES = [
  { to: "/admin", rotulo: "Dashboard", Icone: LayoutDashboard, exato: true },
  { to: "/admin/financeiro", rotulo: "Financeiro", Icone: Wallet, exato: false },
  { to: "/admin/viagens", rotulo: "Viagens", Icone: Map, exato: false },
  { to: "/admin/cancelamentos", rotulo: "Cancelamentos", Icone: Undo2, exato: false },
  { to: "/admin/integracoes", rotulo: "Integrações", Icone: PlugZap, exato: false },
  { to: "/admin/administradores", rotulo: "Administradores", Icone: ShieldCheck, exato: false },
] as const;

function Painel() {
  const eu = useEuAdmin();
  if (eu.isError)
    return (
      <Pagina>
        <Aviso>{mensagemErro(eu.error)}</Aviso>
      </Pagina>
    );
  if (!eu.data) return <Carregando />;
  if (!eu.data.admin)
    return (
      <Pagina>
        <h1 className="font-display mb-3 text-4xl leading-tight">Área da equipe</h1>
        <p className="mb-8 text-lg text-texto-2">Essa área é só da equipe do Viajunto.</p>
        <Button asChild variant="grafite">
          <Link to="/viagens">Voltar para as viagens</Link>
        </Button>
      </Pagina>
    );
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <p className="rotulo mb-2 text-texto-3">Painel administrativo</p>
      <nav aria-label="Painel administrativo" className="mb-8 flex gap-2 overflow-x-auto pb-1">
        {SECOES.map(({ to, rotulo, Icone, exato }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: exato }}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-borda bg-white px-4 font-semibold text-grafite hover:border-borda-forte data-[status=active]:border-grafite data-[status=active]:bg-grafite data-[status=active]:text-areia"
          >
            <Icone aria-hidden className="size-4" /> {rotulo}
          </Link>
        ))}
      </nav>
      <Outlet />
    </main>
  );
}
