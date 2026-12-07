import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Aviso, Carregando, Selo } from "@/components/ui/app";
import { mensagemErro } from "@/lib/api";
import { useViagensAdmin } from "@/lib/consultas";
import { periodo } from "@/lib/datas";
import type { FiltroViagensAdmin } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** Todas as viagens, da mais nova para a mais antiga, com busca e filtro. */
export const Route = createFileRoute("/admin/viagens/")({
  validateSearch: z.object({
    busca: z.string().optional().catch(undefined),
    filtro: z.enum(["todas", "ativas", "pagas", "gratuitas", "esperando", "pendentes"]).optional().catch(undefined),
    pagina: z.number().int().min(1).optional().catch(undefined),
  }),
  component: Viagens,
});

const FILTROS: { valor: FiltroViagensAdmin; rotulo: string }[] = [
  { valor: "todas", rotulo: "Todas" },
  { valor: "ativas", rotulo: "Ativas" },
  { valor: "pagas", rotulo: "Com Passe" },
  { valor: "gratuitas", rotulo: "Sem Passe" },
  { valor: "esperando", rotulo: "Esperando o Passe" },
  { valor: "pendentes", rotulo: "Falta configurar" },
];

function Viagens() {
  const { busca, filtro = "todas", pagina = 1 } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [texto, setTexto] = useState(busca ?? "");
  const lista = useViagensAdmin({ busca, filtro, pagina });

  // Busca enquanto digita, com uma pausa para não chamar a API a cada letra.
  useEffect(() => {
    const t = setTimeout(() => {
      if ((busca ?? "") !== texto.trim()) void navigate({ search: (s) => ({ ...s, busca: texto.trim() || undefined, pagina: undefined }), replace: true });
    }, 350);
    return () => clearTimeout(t);
  }, [texto, busca, navigate]);

  const paginas = lista.data ? Math.max(1, Math.ceil(lista.data.total / lista.data.porPagina)) : 1;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-4xl leading-tight">Viagens</h1>
      <div className="flex flex-col gap-3">
        <label className="relative block">
          <span className="sr-only">Buscar viagem</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-texto-3" />
          <input
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Nome, destino ou e-mail de quem organiza"
            maxLength={80}
            className="h-12 w-full rounded-full border border-borda-forte bg-white pr-4 pl-12 text-base outline-none focus:border-grafite"
          />
        </label>
        <div role="group" aria-label="Filtrar" className="flex flex-wrap gap-2">
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              type="button"
              aria-pressed={filtro === f.valor}
              onClick={() => void navigate({ search: (s) => ({ ...s, filtro: f.valor === "todas" ? undefined : f.valor, pagina: undefined }) })}
              className={cn("min-h-11 rounded-full border px-4 text-[15px] font-semibold", filtro === f.valor ? "border-grafite bg-grafite text-areia" : "border-borda bg-white hover:border-borda-forte")}
            >
              {f.rotulo}
            </button>
          ))}
        </div>
      </div>

      {lista.isError ? (
        <Aviso>{mensagemErro(lista.error)}</Aviso>
      ) : !lista.data ? (
        <Carregando />
      ) : (
        <>
          <p className="text-sm text-texto-3" aria-live="polite">
            {lista.data.total} {lista.data.total === 1 ? "viagem" : "viagens"}
          </p>
          {lista.data.itens.length === 0 ? (
            <p className="text-texto-3">Nenhuma viagem com esse filtro.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {lista.data.itens.map((v) => (
                <li key={v.id}>
                  <Link to="/admin/viagens/$id" params={{ id: v.id }} className="flex min-h-11 items-center gap-4 rounded-3xl border border-borda bg-white p-4 hover:border-borda-forte">
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-bold">{v.nome}</span>
                        <Selo tom={v.plano.origem === "gratuito" ? "areia" : "piscina"}>{v.plano.nome}</Selo>
                        {v.esperandoPasse ? <Selo tom="sol">Esperando o Passe</Selo> : null}
                        {!v.ativa ? <Selo tom="areia">Já acabou</Selo> : null}
                      </span>
                      <span className="text-sm text-texto-3">
                        {v.destino} · {periodo(v.dataIda, v.dataVolta)} · {v.membros} {v.membros === 1 ? "pessoa" : "pessoas"}
                      </span>
                      <span className="truncate text-sm text-texto-3">{v.organizador ? `${v.organizador.nome ?? "Sem nome"} · ${v.organizador.email}` : "Quem criou apagou a conta"}</span>
                    </span>
                    <ChevronRight aria-hidden className="size-5 shrink-0 text-texto-3" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {paginas > 1 ? (
            <nav aria-label="Páginas" className="flex items-center justify-center gap-2">
              <button
                type="button"
                aria-label="Página anterior"
                disabled={pagina <= 1}
                onClick={() => void navigate({ search: (s) => ({ ...s, pagina: pagina - 1 > 1 ? pagina - 1 : undefined }) })}
                className="inline-flex size-11 items-center justify-center rounded-full hover:bg-white disabled:opacity-40"
              >
                <ChevronLeft aria-hidden />
              </button>
              <span className="font-semibold">
                {pagina} de {paginas}
              </span>
              <button
                type="button"
                aria-label="Próxima página"
                disabled={pagina >= paginas}
                onClick={() => void navigate({ search: (s) => ({ ...s, pagina: pagina + 1 }) })}
                className="inline-flex size-11 items-center justify-center rounded-full hover:bg-white disabled:opacity-40"
              >
                <ChevronRight aria-hidden />
              </button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
