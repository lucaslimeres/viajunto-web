import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Check, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Aviso, Carregando, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { dataHora } from "@/features/admin/formatos";
import { Secao } from "@/features/admin/pecas";
import { mensagemErro } from "@/lib/api";
import { useIntegracoes, useSalvarIntegracao } from "@/lib/consultas";
import type { Integracao, OpcaoIntegracao } from "@/lib/tipos";

/**
 * As opções gratuitas e pagas da busca de lugares e da leitura da nota (decisão 28). A API tenta
 * as ligadas de cima para baixo e passa para a próxima se uma falhar. Pelo menos uma fica ligada.
 */
export const Route = createFileRoute("/admin/integracoes")({
  component: Integracoes,
});

function Integracoes() {
  const lista = useIntegracoes();
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-4xl leading-tight">Integrações</h1>
        <p className="mt-2 text-texto-2">
          Ligue, desligue e ponha em ordem. A de cima é a primeira que a gente
          tenta; se ela falhar, vai a próxima ligada.
        </p>
      </div>
      {lista.isError ? (
        <Aviso>{mensagemErro(lista.error)}</Aviso>
      ) : !lista.data ? (
        <Carregando />
      ) : (
        lista.data.integracoes.map((i) => (
          <Servico key={i.servico} integracao={i} />
        ))
      )}
    </div>
  );
}

function Servico({ integracao }: { integracao: Integracao }) {
  const salvar = useSalvarIntegracao();
  const [opcoes, setOpcoes] = useState<OpcaoIntegracao[]>(integracao.opcoes);
  const [salvo, setSalvo] = useState(false);
  const mudou = opcoes.some(
    (o, i) =>
      o.id !== integracao.opcoes[i]?.id ||
      o.ativa !== integracao.opcoes[i]?.ativa,
  );
  const ligadas = opcoes.filter((o) => o.ativa).length;

  const mover = (de: number, para: number) =>
    setOpcoes((atual) => {
      const nova = [...atual];
      const [item] = nova.splice(de, 1);
      nova.splice(para, 0, item!);
      return nova;
    });
  const alternar = (id: string) => {
    setSalvo(false);
    setOpcoes((atual) =>
      atual.map((o) => (o.id === id ? { ...o, ativa: !o.ativa } : o)),
    );
  };

  return (
    <div role="region" aria-label={integracao.nome}>
      <Secao titulo={integracao.nome}>
        <div className="flex flex-col gap-4 rounded-3xl border border-borda bg-white p-5">
          <ol className="flex flex-col divide-y divide-borda">
            {opcoes.map((o, i) => {
              const ultima = o.ativa && ligadas === 1;
              return (
                <li
                  key={o.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4 first:pt-0 last:pb-0"
                >
                  <span
                    className="font-display w-6 text-2xl text-texto-3"
                    aria-label={`Prioridade ${i + 1}`}
                  >
                    {i + 1}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-2 font-semibold">
                      {o.nome}
                      <Selo tom={o.tipo === "gratuita" ? "piscina" : "sol"}>
                        {o.tipo === "gratuita" ? "Gratuita" : "Paga"}
                      </Selo>
                    </span>
                    <span className="text-sm text-texto-2">{o.descricao}</span>
                    {!o.configurada ? (
                      <span className="flex items-center gap-1 text-sm font-semibold text-link">
                        <TriangleAlert aria-hidden className="size-4" /> Falta
                        configurar na Railway: ligada, ela é pulada.
                      </span>
                    ) : null}
                  </span>
                  <span className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Subir ${o.nome}`}
                      disabled={i === 0}
                      onClick={() => {
                        setSalvo(false);
                        mover(i, i - 1);
                      }}
                      className="inline-flex size-11 items-center justify-center rounded-full text-grafite hover:bg-areia disabled:opacity-30"
                    >
                      <ArrowUp aria-hidden className="size-5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Descer ${o.nome}`}
                      disabled={i === opcoes.length - 1}
                      onClick={() => mover(i, i + 1)}
                      className="inline-flex size-11 items-center justify-center rounded-full text-grafite hover:bg-areia disabled:opacity-30"
                    >
                      <ArrowDown aria-hidden className="size-5" />
                    </button>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={o.ativa}
                      aria-label={`${o.nome} ligada`}
                      title={
                        ultima ? "Pelo menos uma opção fica ligada" : undefined
                      }
                      disabled={ultima}
                      onClick={() => alternar(o.id)}
                      className="inline-flex min-h-11 items-center px-1 disabled:cursor-not-allowed"
                    >
                      <span
                        className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${o.ativa ? "bg-piscina" : "bg-borda-forte"} ${ultima ? "opacity-60" : ""}`}
                      >
                        <span
                          className={`size-5 rounded-full bg-white shadow transition-transform ${o.ativa ? "translate-x-5" : ""}`}
                        />
                      </span>
                    </button>
                  </span>
                </li>
              );
            })}
          </ol>
          {ligadas === 1 ? (
            <p className="text-sm text-texto-3">
              Pelo menos uma opção fica ligada.
            </p>
          ) : null}
          <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
          {salvo && !mudou ? (
            <p
              role="status"
              className="flex items-center gap-2 rounded-2xl bg-piscina-claro px-5 py-3 font-semibold text-tinta-piscina"
            >
              <Check aria-hidden className="size-5" /> Salvo. Vale a partir de
              agora.
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="grafite"
              disabled={!mudou || salvar.isPending}
              onClick={() =>
                salvar.mutate(
                  {
                    servico: integracao.servico,
                    opcoes: opcoes.map(({ id, ativa }) => ({ id, ativa })),
                  },
                  {
                    onSuccess: (d) => {
                      setOpcoes(d.opcoes);
                      setSalvo(true);
                    },
                  },
                )
              }
            >
              Salvar
            </Button>
            {mudou ? (
              <Button
                type="button"
                variant="contorno"
                onClick={() => setOpcoes(integracao.opcoes)}
              >
                Desfazer
              </Button>
            ) : null}
            {integracao.atualizadoEm ? (
              <span className="text-sm text-texto-3">
                Mudou em {dataHora(integracao.atualizadoEm)}
                {integracao.atualizadoPor
                  ? `, por ${integracao.atualizadoPor}`
                  : ""}
              </span>
            ) : (
              <span className="text-sm text-texto-3">
                Do jeito padrão: as duas ligadas, a gratuita primeiro.
              </span>
            )}
          </div>
        </div>
      </Secao>
    </div>
  );
}
