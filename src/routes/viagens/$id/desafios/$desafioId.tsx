import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { MessageCircle, Trash2 } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { FigurinhaSecreta, OpcoesDeVoto, QuemNaoVotou, Ranking, Vencedor } from "@/features/viagens/desafios";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useDesafio, useEncerrarDesafio, useExcluirDesafio, useRevelarDesafio, useVotar } from "@/lib/consultas";
import { participacao, textoPrazo, textoResultado, topo } from "@/lib/desafios";
import type { Desafio } from "@/lib/tipos";

/** Votação ou desafio: votar, encerrar, revelar junto e o resultado (1.6). Igual ao app. */
export const Route = createFileRoute("/viagens/$id/desafios/$desafioId")({
  component: () => (
    <AreaLogada>
      <TelaDesafio />
    </AreaLogada>
  ),
});

function TelaDesafio() {
  const { id, desafioId } = Route.useParams();
  const navegar = useNavigate();
  const desafio = useDesafio(id, desafioId);
  const excluir = useExcluirDesafio(id);
  const d = desafio.data;
  const voltar = <Voltar to="/viagens/$id/desafios" params={{ id }} rotulo="Desafios" />;

  if (desafio.isError)
    return (
      <Pagina>
        {voltar}
        <Aviso>{mensagemErro(desafio.error)}</Aviso>
      </Pagina>
    );
  if (!d) return <Carregando />;

  const marcas = [d.status === "aberta" ? topo(d) : `${d.tipo === "desafio" ? `DESAFIO ${d.status === "revelada" ? "REVELADO" : "ENCERRADO"}` : `VOTAÇÃO ${d.status === "revelada" ? "REVELADA" : "ENCERRADA"}`} · ${participacao(d).toUpperCase()}`];
  if (d.anonimo) marcas.push("ANÔNIMA");

  return (
    <Pagina>
      <div className="flex items-start justify-between gap-4">
        {voltar}
        {d.podeApagar ? (
          <Confirmar
            gatilho={
              <Button variant="contorno" tamanho="pequeno" aria-label="Apagar">
                <Trash2 aria-hidden className="text-link" />
              </Button>
            }
            titulo={`Apagar "${d.titulo}"?`}
            texto="Os votos somem junto."
            confirmar="Apagar"
            aoConfirmar={() => excluir.mutate(d.id, { onSuccess: () => void navegar({ to: "/viagens/$id/desafios", params: { id } }) })}
          />
        ) : null}
      </div>
      <Aviso>{excluir.isError ? mensagemErro(excluir.error) : null}</Aviso>
      <p className="mb-1 text-[13px] font-bold tracking-wide text-texto-3">{marcas.join(" · ")}</p>
      <h1 className="font-display mb-6 text-4xl leading-tight">{d.titulo}</h1>
      <div className="flex max-w-xl flex-col gap-5">
        {d.status === "aberta" ? <Aberta viagemId={id} desafio={d} /> : d.status === "encerrada" ? <Encerrada viagemId={id} desafio={d} /> : <Revelada desafio={d} />}
      </div>
    </Pagina>
  );
}

function Aberta({ viagemId, desafio: d }: { viagemId: string; desafio: Desafio }) {
  const votar = useVotar(viagemId);
  const encerrar = useEncerrarDesafio(viagemId);
  return (
    <>
      <p className="text-texto-2">
        {d.tipo === "desafio" ? "O grupo decide: vote em quem cumpriu. " : ""}
        {participacao(d)}
        {d.encerraEm ? ` · ${textoPrazo(d.encerraEm).toLowerCase()}` : " · encerra quando todo mundo votar"}
      </p>
      <div className="flex flex-col gap-3.5 rounded-[28px] bg-sol p-5 text-tinta-coral">
        <OpcoesDeVoto desafio={d} votando={votar.isPending} aoVotar={(opcaoId) => votar.mutate({ desafioId: d.id, opcaoId })} />
        <p className="text-sm">
          {d.meuVoto ? "Voto registrado! Dá para trocar até encerrar." : "Escolha para votar."} {d.anonimo ? "Ninguém vê em quem você votou." : "Depois de revelado, todo mundo vê os votos."}
        </p>
      </div>
      <Aviso>{(votar.error ?? encerrar.error) ? mensagemErro(votar.error ?? encerrar.error) : null}</Aviso>
      <QuemNaoVotou desafio={d} />
      {d.podeEncerrar ? (
        <Confirmar
          gatilho={
            <Button variant="contorno" tamanho="grande" disabled={encerrar.isPending}>
              Encerrar votação
            </Button>
          }
          titulo="Encerrar agora?"
          texto="Ninguém mais vota. Depois é só revelar o resultado junto com a galera."
          confirmar="Encerrar"
          aoConfirmar={() => encerrar.mutate(d.id)}
        />
      ) : null}
    </>
  );
}

function Encerrada({ viagemId, desafio: d }: { viagemId: string; desafio: Desafio }) {
  const revelar = useRevelarDesafio(viagemId);
  return (
    <div className="flex flex-col items-center gap-4 py-6 text-center">
      <FigurinhaSecreta />
      <h2 className="font-display text-3xl">A votação encerrou!</h2>
      <p className="text-texto-2">Junta a galera e revela junto. O resultado aparece para todo mundo ao mesmo tempo.</p>
      <Aviso>{revelar.isError ? mensagemErro(revelar.error) : null}</Aviso>
      <Button tamanho="grande" disabled={revelar.isPending} onClick={() => revelar.mutate(d.id)}>
        Revelar resultado
      </Button>
    </div>
  );
}

function Revelada({ desafio: d }: { desafio: Desafio }) {
  const vencedores = d.resultado?.opcoes.filter((o) => o.vencedor) ?? [];
  return (
    <>
      {vencedores.length ? vencedores.map((o) => <Vencedor key={o.id} opcao={o} figurinha={d.valeFigurinha} />) : <p className="text-texto-2">Ninguém votou dessa vez.</p>}
      {d.resultado?.votos ? (
        <section className="flex flex-col gap-2.5">
          <h2 className="text-lg font-bold">Resultado completo</h2>
          <Ranking desafio={d} />
        </section>
      ) : null}
      <QuemNaoVotou desafio={d} />
      <Button asChild variant="contorno" tamanho="grande">
        <a href={`https://wa.me/?text=${encodeURIComponent(textoResultado(d))}`} target="_blank" rel="noreferrer">
          <MessageCircle aria-hidden /> Mandar no WhatsApp
        </a>
      </Button>
    </>
  );
}
