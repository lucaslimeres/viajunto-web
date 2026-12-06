import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Camera, Clock, MessageCircle, Sticker, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { FigurinhaSecreta, OpcoesDeVoto, QuemNaoVotou, Ranking, Vencedor } from "@/features/viagens/desafios";
import { enviarFoto, prepararFoto, type Preparada } from "@/features/viagens/envio-fotos";
import { CartaoProva, EscolherFotos } from "@/features/viagens/fotos";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { chaves, useCurtir, useDesafio, useEncerrarDesafio, useExcluirDesafio, useRevelarDesafio, useVotar } from "@/lib/consultas";
import { naFrente, participacao, textoPrazo, textoResultado, topo } from "@/lib/desafios";
import { horaDaFoto, LEGENDA_MAX, provasEnviadas, quandoFoi } from "@/lib/fotos";
import type { Desafio } from "@/lib/tipos";

/** Votação ou desafio: votar, encerrar, revelar junto e o resultado (1.6); o desafio com foto manda e mostra as provas (1.7). Igual ao app. */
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

  const comFoto = d.prova === "foto";
  const marcas = [d.status === "aberta" || comFoto ? topo(d) : `${d.tipo === "desafio" ? `DESAFIO ${d.status === "revelada" ? "REVELADO" : "ENCERRADO"}` : `VOTAÇÃO ${d.status === "revelada" ? "REVELADA" : "ENCERRADA"}`} · ${participacao(d).toUpperCase()}`];
  if (d.anonimo && !comFoto) marcas.push("ANÔNIMA");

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
            texto={comFoto ? "As provas continuam na galeria." : "Os votos somem junto."}
            confirmar="Apagar"
            aoConfirmar={() => excluir.mutate(d.id, { onSuccess: () => void navegar({ to: "/viagens/$id/desafios", params: { id } }) })}
          />
        ) : null}
      </div>
      <Aviso>{excluir.isError ? mensagemErro(excluir.error) : null}</Aviso>
      <p className="mb-1 text-[13px] font-bold tracking-wide text-texto-3">{marcas.join(" · ")}</p>
      <h1 className="font-display mb-6 text-4xl leading-tight">{d.titulo}</h1>
      <div className="flex max-w-xl flex-col gap-5">
        {comFoto ? <ComFoto viagemId={id} desafio={d} /> : d.status === "aberta" ? <Aberta viagemId={id} desafio={d} /> : d.status === "encerrada" ? <Encerrada viagemId={id} desafio={d} /> : <Revelada viagemId={id} desafio={d} />}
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

/** Desafio com foto (1.7): prazo, provas e prêmio; mandar a prova; e as provas da galera, da foto mais cedo para a mais tarde. */
function ComFoto({ viagemId, desafio: d }: { viagemId: string; desafio: Desafio }) {
  const curtir = useCurtir(viagemId);
  const encerrar = useEncerrarDesafio(viagemId);
  const [escolhida, setEscolhida] = useState<Preparada | null>(null);
  const [lendo, setLendo] = useState<string | null>(null);
  const aberta = d.status === "aberta";
  const provas = d.provas ?? [];
  const primeiro = naFrente(d);
  const prazo = d.encerraEm ? textoPrazo(d.encerraEm).replace(/^Encerra /, "") : "Sem prazo";

  async function escolher(arquivos: File[]) {
    const f = arquivos[0];
    if (!f) return;
    setLendo(null);
    try {
      setEscolhida(await prepararFoto(f));
    } catch (e) {
      setLendo(mensagemErro(e, "Não deu para ler essa foto. Tente outra."));
    }
  }

  return (
    <>
      {!aberta ? (
        primeiro ? (
          <div className="rounded-[28px] bg-sol p-5 text-tinta-coral">
            <p className="text-xs font-bold tracking-wider">QUEM LEVOU</p>
            <p className="font-display text-3xl text-grafite">{primeiro.voce ? `${primeiro.nome} (você)` : primeiro.nome}</p>
            <p className="text-sm">
              Foto tirada às {horaDaFoto(provas[0]!.foto.tiradaEm)}
              {d.valeFigurinha ? " · ganhou a figurinha" : ""}
            </p>
          </div>
        ) : (
          <p className="text-texto-2">Ninguém mandou prova dessa vez.</p>
        )
      ) : null}
      <section aria-label="Prazo e provas" className="flex flex-col gap-3.5 rounded-[28px] bg-piscina-claro p-5 text-tinta-piscina">
        <dl className="grid grid-cols-3 gap-2.5">
          <div>
            <dt className="text-sm">{aberta ? "Encerra" : "Encerrou"}</dt>
            <dd className="text-[17px] font-bold">{aberta ? prazo : "Já acabou"}</dd>
          </div>
          <div>
            <dt className="text-sm">Provas</dt>
            <dd className="text-[17px] font-bold">{provasEnviadas(d)}</dd>
          </div>
          <div>
            <dt className="text-sm">Prêmio</dt>
            <dd className="text-[17px] font-bold">{d.valeFigurinha ? "Figurinha" : "A glória"}</dd>
          </div>
        </dl>
        <p className="text-[15px]">Vale o horário em que a foto foi tirada, não o do envio.</p>
        {aberta && !escolhida ? (
          <EscolherFotos varias={false} aoEscolher={(a) => void escolher(a)} tamanho="grande">
            <Camera aria-hidden /> {d.minhaProva ? "Trocar minha prova" : "Enviar minha prova"}
          </EscolherFotos>
        ) : null}
        <Aviso>{lendo}</Aviso>
      </section>
      {aberta && escolhida ? <EnviarProva viagemId={viagemId} desafio={d} foto={escolhida} aoTerminar={() => setEscolhida(null)} /> : null}
      <section className="flex flex-col gap-2.5">
        <h2 className="text-xl font-bold">Provas da galera</h2>
        {provas.length ? (
          <ul className="flex flex-col gap-2.5">
            {provas.map((p) => (
              <CartaoProva key={p.foto.id} viagemId={viagemId} prova={p} curtindo={curtir.isPending} aoCurtir={() => curtir.mutate({ fotoId: p.foto.id, curtir: !p.foto.curti })} />
            ))}
          </ul>
        ) : (
          <p className="text-texto-3">{aberta ? "Ninguém mandou ainda. Sai na frente!" : "Nenhuma prova."}</p>
        )}
        <Aviso>{(curtir.error ?? encerrar.error) ? mensagemErro(curtir.error ?? encerrar.error) : null}</Aviso>
      </section>
      {aberta && d.podeEncerrar ? (
        <Confirmar
          gatilho={
            <Button variant="contorno" tamanho="grande" disabled={encerrar.isPending}>
              Encerrar desafio
            </Button>
          }
          titulo="Encerrar agora?"
          texto="Ninguém mais manda prova, e quem tirou a foto primeiro leva."
          confirmar="Encerrar"
          aoConfirmar={() => encerrar.mutate(d.id)}
        />
      ) : null}
      {!aberta ? <VerFigurinha viagemId={viagemId} desafio={d} /> : null}
      {!aberta ? (
        <Button asChild variant="contorno" tamanho="grande">
          <a href={`https://wa.me/?text=${encodeURIComponent(textoResultado(d))}`} target="_blank" rel="noreferrer">
            <MessageCircle aria-hidden /> Mandar no WhatsApp
          </a>
        </Button>
      ) : null}
    </>
  );
}

/** A foto escolhida, o horário dela e a legenda, antes de mandar a prova. */
function EnviarProva({ viagemId, desafio: d, foto, aoTerminar }: { viagemId: string; desafio: Desafio; foto: Preparada; aoTerminar: () => void }) {
  const qc = useQueryClient();
  const [legenda, setLegenda] = useState("");
  useEffect(() => () => URL.revokeObjectURL(foto.previa), [foto.previa]);
  const enviar = useMutation({
    mutationFn: () => enviarFoto(viagemId, foto, { legenda: legenda.trim() || null, desafioId: d.id }),
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({ queryKey: chaves.desafio(viagemId, d.id) }), qc.invalidateQueries({ queryKey: chaves.desafios(viagemId), exact: true }), qc.invalidateQueries({ queryKey: chaves.fotos(viagemId), exact: true })]);
      aoTerminar();
    },
  });
  return (
    <section aria-label="Sua prova" className="flex flex-col gap-4 rounded-[28px] border border-borda bg-white p-5">
      <h2 className="text-xl font-bold">Sua prova</h2>
      <img src={foto.previa} alt="Foto escolhida" className="max-h-80 w-full rounded-[20px] bg-borda object-cover" />
      <p className={`flex items-center gap-2.5 rounded-[18px] p-3.5 font-semibold ${foto.tiradaEm ? "bg-piscina-claro" : "bg-sol-claro"}`}>
        <Clock aria-hidden className="size-5 shrink-0" />
        {foto.tiradaEm ? `Tirada em ${quandoFoi({ tiradaEm: foto.tiradaEm, semHorario: false }).toLowerCase()}` : "Essa foto não tem o horário de quando foi tirada. Vale o do envio."}
      </p>
      <Campo rotulo="Legenda (opcional)" placeholder="Ex.: Achei que ia ganhar. Água gelada!" value={legenda} onChange={(e) => setLegenda(e.target.value)} maxLength={LEGENDA_MAX} />
      <Aviso>{enviar.isError ? mensagemErro(enviar.error) : null}</Aviso>
      <div className="flex flex-wrap gap-2">
        <Button tamanho="grande" disabled={enviar.isPending} onClick={() => enviar.mutate()}>
          Enviar prova
        </Button>
        <Button variant="contorno" tamanho="grande" disabled={enviar.isPending} onClick={aoTerminar}>
          Escolher outra
        </Button>
      </div>
    </section>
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

/** Quem levou ganha a figurinha (1.9): o primeiro vencedor abre direto no álbum. */
function VerFigurinha({ viagemId, desafio: d }: { viagemId: string; desafio: Desafio }) {
  const vencedor = d.prova === "foto" ? (naFrente(d)?.id ?? null) : (d.resultado?.opcoes.find((o) => o.vencedor)?.id ?? null);
  if (!d.valeFigurinha || !vencedor) return null;
  return (
    <Button asChild tamanho="grande">
      <Link to="/viagens/$id/figurinha" params={{ id: viagemId }} search={{ desafioId: d.id, vencedor }}>
        <Sticker aria-hidden /> Ver figurinha
      </Link>
    </Button>
  );
}

function Revelada({ viagemId, desafio: d }: { viagemId: string; desafio: Desafio }) {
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
      <VerFigurinha viagemId={viagemId} desafio={d} />
      <Button asChild variant="contorno" tamanho="grande">
        <a href={`https://wa.me/?text=${encodeURIComponent(textoResultado(d))}`} target="_blank" rel="noreferrer">
          <MessageCircle aria-hidden /> Mandar no WhatsApp
        </a>
      </Button>
    </>
  );
}
