import { createFileRoute, useRouter } from "@tanstack/react-router";
import { BellOff, Car, Sparkles, Sticker, Trophy, Users, Wallet } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import {
  useMarcarLida,
  useMarcarTodasLidas,
  useNotificacoes,
  useViagem,
} from "@/lib/consultas";
import { grupoDoDia, quando } from "@/lib/datas";
import { linkValido } from "@/lib/links";
import type { Notificacao } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** Notificações da viagem, igual ao app. No site não chega aviso no celular: só a lista. */
export const Route = createFileRoute("/viagens/$id/notificacoes")({
  component: () => (
    <AreaLogada>
      <TelaNotificacoes />
    </AreaLogada>
  ),
});

const GRUPOS = ["Hoje", "Ontem", "Antes"] as const;

function TelaNotificacoes() {
  const { id } = Route.useParams();
  const router = useRouter();
  const viagem = useViagem(id);
  const lista = useNotificacoes(id);
  const marcarTodas = useMarcarTodasLidas(id);
  const marcarLida = useMarcarLida();
  const voltar = (
    <Voltar
      to="/viagens/$id"
      params={{ id }}
      rotulo={viagem.data?.nome ?? "Viagem"}
    />
  );

  if (lista.isError)
    return (
      <Pagina>
        {voltar}
        <Aviso>{mensagemErro(lista.error)}</Aviso>
      </Pagina>
    );
  if (!lista.data) return <Carregando />;
  const { itens, naoLidas } = lista.data;
  const agora = new Date();

  function abrir(n: Notificacao) {
    if (!n.lida) marcarLida.mutate(n.id);
    if (linkValido(n.link)) router.history.push(n.link);
  }

  return (
    <Pagina>
      {voltar}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-4xl leading-tight">Notificações</h1>
        {naoLidas > 0 ? (
          <Button
            variant="texto"
            disabled={marcarTodas.isPending}
            onClick={() => marcarTodas.mutate()}
          >
            Marcar todas como lidas
          </Button>
        ) : null}
      </div>
      <Aviso>
        {marcarTodas.isError ? mensagemErro(marcarTodas.error) : null}
      </Aviso>

      {itens.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <BellOff aria-hidden className="size-8 text-texto-3" />
          <p className="font-semibold">Nada por aqui ainda</p>
          <p className="text-sm text-texto-3">
            Quando alguém entrar na viagem, a gente te avisa.
          </p>
        </div>
      ) : (
        GRUPOS.map((grupo) => {
          const doGrupo = itens.filter(
            (n) => grupoDoDia(n.criadoEm, agora) === grupo,
          );
          if (!doGrupo.length) return null;
          return (
            <section key={grupo} aria-label={grupo} className="mb-6">
              <h2 className="mb-3 text-[13px] font-bold tracking-wide text-texto-3 uppercase">
                {grupo}
              </h2>
              <ul className="flex flex-col gap-3">
                {doGrupo.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => abrir(n)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-3xl border p-4 text-left",
                        n.lida
                          ? "border-transparent hover:bg-white"
                          : "border-borda bg-white hover:border-borda-forte",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "inline-flex size-11 shrink-0 items-center justify-center rounded-2xl",
                          dinheiro(n.tipo) || n.tipo === "passe_liberado" ? "bg-piscina-claro text-tinta-piscina" : n.tipo === "figurinha_ganha" ? "bg-sol text-grafite" : desafio(n.tipo) ? "bg-sol-claro text-grafite" : "bg-lavanda text-grafite",
                        )}
                      >
                        {dinheiro(n.tipo) ? <Wallet className="size-5" /> : n.tipo === "passe_liberado" ? <Sparkles className="size-5" /> : n.tipo === "figurinha_ganha" ? <Sticker className="size-5" /> : desafio(n.tipo) ? <Trophy className="size-5" /> : n.tipo.startsWith("carro_") ? <Car className="size-5" /> : <Users className="size-5" />}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        {n.lida ? null : (
                          <span className="sr-only">Não lida: </span>
                        )}
                        <span className={n.lida ? "" : "font-semibold"}>
                          {n.texto}
                        </span>
                        <span className="text-sm text-texto-3">
                          {quando(n.criadoEm, agora)}
                        </span>
                      </span>
                      {n.lida ? null : (
                        <span
                          aria-hidden
                          className="mt-1.5 size-2.5 shrink-0 rounded-full bg-coral"
                        />
                      )}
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

/** Despesa, Pix e cobrança ganham o ícone do dinheiro (azul piscina), igual ao app. */
const dinheiro = (tipo: string) => tipo === "despesa_nova" || tipo === "cobranca" || tipo.startsWith("pagamento_");
/** Desafios e votações ganham o troféu no amarelo. */
const desafio = (tipo: string) => tipo === "desafio_novo" || tipo === "votacao_encerrada" || tipo === "resultado_revelado" || tipo === "prova_na_frente";
