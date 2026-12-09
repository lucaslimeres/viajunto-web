import { createFileRoute, Link } from "@tanstack/react-router";
import { Camera, ChevronRight, Plus, Sticker, Trophy } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { AbasViagem } from "@/features/viagens/abas";
import { OpcoesDeVoto } from "@/features/viagens/desafios";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useDesafios, useViagem, useVotar } from "@/lib/consultas";
import { participacao, resumo, textoPrazo, topo } from "@/lib/desafios";
import { cn } from "@/lib/utils";

/** Desafios da viagem (1.6): a votação aberta em destaque, para votar ali mesmo, e a lista do grupo. Igual à aba do app. */
export const Route = createFileRoute("/viagens/$id/desafios/")({
  component: () => (
    <AreaLogada>
      <TelaDesafios />
    </AreaLogada>
  ),
});

function TelaDesafios() {
  const { id } = Route.useParams();
  const desafios = useDesafios(id);
  const votar = useVotar(id);
  // Só quem organiza cria; a galera vota e manda a prova.
  const criaDesafio = useViagem(id).data?.papel === "organizador";
  const lista = desafios.data;
  // O destaque é a votação aberta, para votar ali mesmo; o desafio com foto abre a página dele.
  const destaque = lista?.find((d) => d.status === "aberta" && d.prova !== "foto");
  const resto = lista?.filter((d) => d !== destaque) ?? [];

  return (
    <Pagina>
      <Voltar to="/viagens" rotulo="Suas viagens" />
      <AbasViagem id={id} atual="desafios" />
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-display text-4xl leading-tight">Desafios</h1>
        {criaDesafio ? (
          <Button asChild variant="grafite">
            <Link to="/viagens/$id/criar-desafio" params={{ id }}>
              <Plus aria-hidden /> Criar
            </Link>
          </Button>
        ) : null}
      </div>
      {desafios.isError ? (
        <Aviso>{mensagemErro(desafios.error)}</Aviso>
      ) : !lista ? (
        <Carregando />
      ) : (
        <>
          {destaque ? (
            <section aria-label="Votação aberta" className="mb-8 flex flex-col gap-4 rounded-[28px] bg-sol p-6 text-tinta-coral">
              <p className="text-[13px] font-bold tracking-wide">{topo(destaque)}</p>
              <h2 className="font-display text-3xl leading-tight text-grafite">{destaque.titulo}</h2>
              <OpcoesDeVoto desafio={destaque} votando={votar.isPending} aoVotar={(opcaoId) => votar.mutate({ desafioId: destaque.id, opcaoId })} />
              <Aviso>{votar.isError ? mensagemErro(votar.error) : null}</Aviso>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  {participacao(destaque)} · {destaque.meuVoto ? "dá para trocar o voto" : "escolha para votar"}
                  {destaque.encerraEm ? ` · ${textoPrazo(destaque.encerraEm).toLowerCase()}` : ""}
                </span>
                <Link to="/viagens/$id/desafios/$desafioId" params={{ id, desafioId: destaque.id }} className="inline-flex min-h-11 items-center font-bold text-grafite underline">
                  Ver detalhes
                </Link>
              </div>
            </section>
          ) : null}

          {!lista.length ? (
            <div className="flex flex-col items-center gap-2 rounded-3xl border border-borda bg-white p-8 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-sol-claro">
                <Trophy aria-hidden className="size-6" />
              </span>
              <p className="font-bold">Nenhum desafio ainda</p>
              <p className="text-sm text-texto-3">
                {criaDesafio ? "Quem foi o mais proativo? Primeiro a entrar no mar? Crie uma votação e a galera decide." : "Quem organiza cria os desafios e as votações. Quando abrir um, é só votar!"}
              </p>
              {criaDesafio ? (
                <Button asChild className="mt-2">
                  <Link to="/viagens/$id/criar-desafio" params={{ id }}>
                    Criar o primeiro
                  </Link>
                </Button>
              ) : null}
            </div>
          ) : null}

          {resto.length ? (
            <section>
              <h2 className="mb-3 text-lg font-bold">Desafios da galera</h2>
              <ul className="flex flex-col gap-2.5">
                {resto.map((d) => (
                  <li key={d.id}>
                    <Link
                      to="/viagens/$id/desafios/$desafioId"
                      params={{ id, desafioId: d.id }}
                      className="flex min-h-16 items-center gap-4 rounded-[20px] border border-borda bg-white p-3.5 hover:border-borda-forte"
                    >
                      <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl", d.tipo === "desafio" ? "bg-piscina-claro" : "bg-sol-claro")}>
                        {d.prova === "foto" ? <Camera aria-hidden className="size-5" /> : <Trophy aria-hidden className="size-5" />}
                      </span>
                      <span className="flex flex-1 flex-col">
                        <span className="text-[17px] font-bold">{d.titulo}</span>
                        <span className="text-sm text-texto-3">{resumo(d)}</span>
                      </span>
                      {d.status === "encerrada" ? <span role="img" aria-label="Falta revelar" className="size-2.5 rounded-full bg-coral" /> : null}
                      <ChevronRight aria-hidden className="size-5 text-texto-3" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {lista.some((d) => d.valeFigurinha) ? (
            <Link to="/viagens/$id/premiacao" params={{ id }} className="flex min-h-16 items-center gap-4 rounded-[20px] bg-noite p-3.5 text-areia hover:opacity-90">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-sol text-grafite">
                <Sticker aria-hidden className="size-5" />
              </span>
              <span className="flex flex-1 flex-col">
                <span className="text-[17px] font-bold">O álbum da galera</span>
                <span className="text-sm text-lavanda">As figurinhas de quem levou, prontas para os stories</span>
              </span>
              <ChevronRight aria-hidden className="size-5" />
            </Link>
          ) : null}
        </>
      )}
    </Pagina>
  );
}
