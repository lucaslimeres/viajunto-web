import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { BellOff, MapPin, Settings, UserRound, X } from "lucide-react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { IconeNotificacao } from "@/features/notificacoes/icone";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useMarcarLida, useMarcarTodasLidas, useNotificacoes } from "@/lib/consultas";
import { grupoDoDia, quando } from "@/lib/datas";
import { linkValido } from "@/lib/links";
import type { Notificacao } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/**
 * Notificações gerais (decisão 33): os avisos de todas as viagens e os da conta (compras e
 * reembolsos), cada um com a viagem de que trata. `?viagem=` mostra só uma. Igual ao app; no site
 * não chega aviso no celular, só a lista.
 */
export const Route = createFileRoute("/notificacoes/")({
  validateSearch: z.object({ viagem: z.string().optional().catch(undefined) }),
  component: () => (
    <AreaLogada>
      <TelaNotificacoes />
    </AreaLogada>
  ),
});

const GRUPOS = ["Hoje", "Ontem", "Antes"] as const;

function TelaNotificacoes() {
  const { viagem } = Route.useSearch();
  const router = useRouter();
  const lista = useNotificacoes(viagem);
  const marcarTodas = useMarcarTodasLidas(viagem);
  const marcarLida = useMarcarLida();

  if (lista.isError)
    return (
      <Pagina>
        <Voltar to="/viagens" rotulo="Suas viagens" />
        <Aviso>{mensagemErro(lista.error)}</Aviso>
      </Pagina>
    );
  if (!lista.data) return <Carregando />;
  const { itens, naoLidas } = lista.data;
  const agora = new Date();
  const nomeDoFiltro = viagem ? (itens.find((n) => n.viagemId === viagem)?.viagem?.nome ?? "Uma viagem") : null;

  function abrir(n: Notificacao) {
    if (!n.lida) marcarLida.mutate(n.id);
    if (linkValido(n.link)) router.history.push(n.link);
  }

  return (
    <Pagina>
      <Voltar to="/viagens" rotulo="Suas viagens" />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-4xl leading-tight">Notificações</h1>
        <div className="flex flex-wrap items-center gap-1">
          {naoLidas > 0 ? (
            <Button variant="texto" disabled={marcarTodas.isPending} onClick={() => marcarTodas.mutate()}>
              Marcar todas como lidas
            </Button>
          ) : null}
          <Link to="/notificacoes/preferencias" aria-label="Preferências de notificação" className="inline-flex size-11 items-center justify-center rounded-full text-grafite hover:bg-white">
            <Settings aria-hidden className="size-5" />
          </Link>
        </div>
      </div>
      {nomeDoFiltro ? (
        <Link to="/notificacoes" search={{}} className="mb-6 inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-grafite px-4 font-semibold text-areia">
          <MapPin aria-hidden className="size-4" /> Só {nomeDoFiltro}
          <X aria-label="Ver todas" className="size-4" />
        </Link>
      ) : null}
      <Aviso>{marcarTodas.isError ? mensagemErro(marcarTodas.error) : null}</Aviso>

      {itens.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <BellOff aria-hidden className="size-8 text-texto-3" />
          <p className="font-semibold">Nada por aqui ainda</p>
          <p className="text-sm text-texto-3">Quando a galera mexer nas viagens ou uma compra for concluída, a gente te avisa.</p>
        </div>
      ) : (
        GRUPOS.map((grupo) => {
          const doGrupo = itens.filter((n) => grupoDoDia(n.criadoEm, agora) === grupo);
          if (!doGrupo.length) return null;
          return (
            <section key={grupo} aria-label={grupo} className="mb-6">
              <h2 className="mb-3 text-[13px] font-bold tracking-wide text-texto-3 uppercase">{grupo}</h2>
              <ul className="flex flex-col gap-3">
                {doGrupo.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => abrir(n)}
                      className={cn("flex w-full items-start gap-3 rounded-3xl border p-4 text-left", n.lida ? "border-transparent hover:bg-white" : "border-borda bg-white hover:border-borda-forte")}
                    >
                      <IconeNotificacao tipo={n.tipo} />
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <Origem n={n} />
                        {n.lida ? null : <span className="sr-only">Não lida: </span>}
                        <span className={n.lida ? "" : "font-semibold"}>{n.texto}</span>
                        <span className="text-sm text-texto-3">{quando(n.criadoEm, agora)}</span>
                      </span>
                      {n.lida ? null : <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-full bg-coral" />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </Pagina>
  );
}

/** De onde vem o aviso: o nome da viagem, ou "Sua conta" (compras e reembolsos). */
function Origem({ n }: { n: Notificacao }) {
  if (n.viagem === undefined && !n.viagemId) return null;
  const conta = !n.viagemId;
  return (
    <span className="inline-flex items-center gap-1 text-[13px] font-bold text-texto-3">
      {conta ? <UserRound aria-hidden className="size-3.5" /> : <MapPin aria-hidden className="size-3.5" />}
      {conta ? "Sua conta" : (n.viagem?.nome ?? "Viagem")}
    </span>
  );
}
