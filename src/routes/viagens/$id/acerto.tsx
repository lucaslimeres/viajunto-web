import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Carregando, Confirmar, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useAcerto, useDevolverDoCofrinho, useLembrar, usePagamento, useFotosDaGalera, useRegistrarPix, useViagem } from "@/lib/consultas";
import { descreverPix, reais } from "@/lib/dinheiro";
import { useSessao } from "@/lib/sessao-contexto";
import type { Acerto, Transferencia } from "@/lib/tipos";

/** O cofrinho aparece nas contas como mais uma pessoa (2.1). */
const COFRINHO = "cofrinho";

/** O acerto: quem paga quem (simplificado pela API), com o Pix pronto e a confirmação de quem recebe. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/acerto")({
  component: () => (
    <AreaLogada>
      <TelaAcerto />
    </AreaLogada>
  ),
});

function TelaAcerto() {
  const { id } = Route.useParams();
  const acerto = useAcerto(id);
  return (
    <Pagina>
      <Voltar to="/viagens/$id/contas" params={{ id }} rotulo="Contas" />
      {acerto.isError ? <Aviso>{mensagemErro(acerto.error)}</Aviso> : !acerto.data ? <Carregando /> : <Conteudo viagemId={id} acerto={acerto.data} />}
    </Pagina>
  );
}

function Conteudo({ viagemId, acerto: a }: { viagemId: string; acerto: Acerto }) {
  const fotoDe = useFotosDaGalera(viagemId);
  const { usuario } = useSessao();
  const pagamento = usePagamento(viagemId);
  const lembrar = useLembrar(viagemId);
  // 2.1: quem não tem conta não avisa nem confirma, e o cofrinho não manda Pix sozinho.
  const viagem = useViagem(viagemId).data;
  const organizo = viagem?.papel === "organizador";
  const semConta = new Set(viagem?.membros.filter((m) => m.fantasma).map((m) => m.id) ?? []);
  const registrar = useRegistrarPix(viagemId);
  const devolver = useDevolverDoCofrinho(viagemId);
  const [lembrados, setLembrados] = useState<string[]>([]);
  const [copiado, setCopiado] = useState<string | null>(null);
  const eu = usuario?.id;
  const recebo = a.transferencias.some((t) => t.para.id === eu);
  const avisosSoltos = a.meusAvisos.filter((m) => !a.minhas.some((x) => x.pagamentoId === m.id));
  const total = a.transferencias.length + a.pagas.length;
  const erro = [pagamento.avisar, pagamento.confirmar, pagamento.recusar, pagamento.desfazer, lembrar, registrar, devolver].find((m) => m.isError)?.error;
  const possoRegistrar = (t: Transferencia) =>
    t.situacao === "pendente" &&
    (t.de.id === COFRINHO ? organizo || t.para.id === eu : (semConta.has(t.de.id) || semConta.has(t.para.id)) && (organizo || t.de.id === eu || t.para.id === eu));

  async function copiar(texto: string, chave: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(chave);
    } catch {
      setCopiado(null);
    }
  }

  return (
    <>
      <section className="mb-8 flex flex-col gap-2 rounded-3xl bg-noite p-6 text-areia sm:p-8">
        {a.transferencias.length || a.paraConfirmar.length || a.meusAvisos.length ? (
          <>
            <h1 className="font-display text-4xl leading-tight">{a.transferencias.length === 1 ? "1 Pix e acabou" : `${a.transferencias.length} Pix e acabou`}</h1>
            {a.semSimplificar > a.transferencias.length ? <p className="text-lavanda">A gente simplificou: sem isso, seriam {a.semSimplificar} transferências.</p> : null}
          </>
        ) : (
          <>
            <h1 className="font-display text-4xl leading-tight">Contas zeradas! Amizade preservada.</h1>
            <p className="text-lavanda">{a.pagas.length ? "Todo mundo acertou." : "Ninguém deve nada para ninguém."}</p>
          </>
        )}
      </section>

      {erro ? <Aviso>{mensagemErro(erro)}</Aviso> : null}

      {a.paraConfirmar.length ? (
        <Secao titulo="Para você confirmar">
          {a.paraConfirmar.map((p) => (
            <div key={p.id} className={cartao}>
              <p className="flex items-center gap-3 font-bold">
                <Avatar nome={p.de.nome} foto={fotoDe(p.de.id)} /> {p.de.nome} disse que mandou {reais(p.valor)}
              </p>
              <p className="text-sm text-texto-2">Confira no app do banco antes de confirmar.</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="piscina" disabled={pagamento.confirmar.isPending} onClick={() => pagamento.confirmar.mutate(p.id)}>
                  <Check aria-hidden /> Confirmar que recebi
                </Button>
                <Confirmar
                  titulo="Não chegou?"
                  texto={`A gente avisa ${p.de.nome} que o Pix não apareceu, e a dívida volta para o acerto.`}
                  confirmar="Não recebi"
                  aoConfirmar={() => pagamento.recusar.mutate(p.id)}
                  gatilho={<Button variant="texto">Não recebi</Button>}
                />
              </div>
            </div>
          ))}
        </Secao>
      ) : null}

      {a.minhas.length || avisosSoltos.length ? (
        <Secao titulo="Seus Pix">
          {a.minhas.map((m) => (
            <div key={m.para.id} className={cartao}>
              <div className="flex items-center gap-3">
                <Avatar nome={m.para.nome} foto={fotoDe(m.para.id)} />
                <div>
                  <p className="text-sm text-texto-3">Para {m.para.nome}</p>
                  <p className="font-display text-3xl">{reais(m.valor)}</p>
                </div>
              </div>
              {m.situacao === "aguardando" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Selo tom="piscina">Esperando {m.para.nome} confirmar</Selo>
                  {m.pagamentoId ? (
                    <Button variant="texto" onClick={() => pagamento.desfazer.mutate(m.pagamentoId!)}>
                      Desfazer o aviso
                    </Button>
                  ) : null}
                </div>
              ) : (
                <>
                  {m.pix ? (
                    <>
                      <p className="text-sm text-texto-2">Chave Pix: {descreverPix(m.pix)}</p>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="piscina" onClick={() => void copiar(m.pix!.copiaECola, m.para.id)}>
                          <Copy aria-hidden /> {copiado === m.para.id ? "Pix copiado! Cole no seu banco" : "Copiar Pix copia e cola"}
                        </Button>
                        <Button variant="texto" onClick={() => void copiar(m.pix!.chave, `${m.para.id}-chave`)}>
                          {copiado === `${m.para.id}-chave` ? "Chave copiada" : "Copiar só a chave"}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-texto-2">{m.para.nome} ainda não cadastrou a chave Pix. Pede no grupo!</p>
                  )}
                  <Confirmar
                    titulo={`Já mandou ${reais(m.valor)} para ${m.para.nome}?`}
                    texto={
                      semConta.has(m.para.id)
                        ? `${m.para.nome} ainda não tem conta no app, então o Pix já entra como pago.`
                        : `A gente avisa ${m.para.nome}. O acerto só conta depois que ${m.para.nome} confirmar.`
                    }
                    confirmar="Já paguei"
                    aoConfirmar={() => pagamento.avisar.mutate({ para: m.para.id, valor: m.valor })}
                    gatilho={
                      <Button variant="contorno" className="self-start" disabled={pagamento.avisar.isPending}>
                        Já paguei
                      </Button>
                    }
                  />
                </>
              )}
            </div>
          ))}
          {avisosSoltos.map((m) => (
            <div key={m.id} className={cartao}>
              <p className="font-bold">
                Você avisou {reais(m.valor)} para {m.para.nome}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Selo tom="piscina">Esperando {m.para.nome} confirmar</Selo>
                <Button variant="texto" onClick={() => pagamento.desfazer.mutate(m.id)}>
                  Desfazer o aviso
                </Button>
              </div>
            </div>
          ))}
        </Secao>
      ) : null}

      {recebo && !usuario?.pix ? (
        <div className={`${cartao} mb-8`}>
          <p className="font-bold">Cadastre sua chave Pix</p>
          <p className="text-sm text-texto-2">Assim quem te deve recebe o Pix pronto, com o valor certinho.</p>
          <Button asChild variant="piscina" className="self-start">
            <Link to="/pix">Cadastrar chave Pix</Link>
          </Button>
        </div>
      ) : null}

      {total ? (
        <Secao titulo={`O grupo: ${a.pagas.length} de ${total} pagos`}>
          <div role="img" aria-label={`${a.pagas.length} de ${total} Pix pagos`} className="flex h-2.5 overflow-hidden rounded-full bg-borda">
            <div className="bg-piscina" style={{ flex: a.pagas.length }} />
            <div style={{ flex: a.transferencias.length }} />
          </div>
          <ul className="flex flex-col gap-2">
            {a.transferencias.map((t) => {
              const chave = `${t.de.id}>${t.para.id}`;
              const posso = t.de.id !== eu && t.situacao === "pendente" && !t.de.saiu && t.de.id !== COFRINHO && !semConta.has(t.de.id);
              return (
                <li key={chave} className={linha}>
                  <Quem de={t.de.id === eu ? "Você" : t.de.nome} para={t.para.id === eu ? "você" : t.para.nome} />
                  <span className="font-bold">{reais(t.valor)}</span>
                  {t.situacao === "aguardando" ? (
                    <Selo tom="piscina">Avisou</Selo>
                  ) : possoRegistrar(t) ? (
                    <Confirmar
                      titulo={t.de.id === COFRINHO ? `${reais(t.valor)} do cofrinho voltaram para ${t.para.nome}?` : `${t.de.nome} já mandou ${reais(t.valor)} para ${t.para.nome}?`}
                      texto={t.de.id === COFRINHO ? "Registre quando o dinheiro já estiver com a pessoa." : "Quem não tem conta não confirma pelo app, então o Pix já entra como pago."}
                      confirmar={t.de.id === COFRINHO ? "Voltou" : "Já foi pago"}
                      aoConfirmar={() =>
                        t.de.id === COFRINHO ? devolver.mutate({ para: t.para.id, valor: t.valor }) : registrar.mutate({ de: t.de.id, para: t.para.id, valor: t.valor })
                      }
                      gatilho={
                        <Button variant="texto" tamanho="pequeno" disabled={registrar.isPending || devolver.isPending}>
                          {t.de.id === COFRINHO ? "Voltou" : "Pago"}
                        </Button>
                      }
                    />
                  ) : posso ? (
                    <Button
                      variant="texto"
                      tamanho="pequeno"
                      disabled={lembrados.includes(chave)}
                      onClick={() => lembrar.mutate({ de: t.de.id, para: t.para.id }, { onSuccess: () => setLembrados((l) => [...l, chave]) })}
                    >
                      {lembrados.includes(chave) ? "Lembrado" : "Lembrar"}
                    </Button>
                  ) : null}
                </li>
              );
            })}
            {a.pagas.map((p) => (
              <li key={p.id} className={`${linha} text-texto-3`}>
                <Quem de={p.de.id === eu ? "Você" : p.de.nome} para={p.para.id === eu ? "você" : p.para.nome} />
                <span>{reais(p.valor)}</span>
                <Selo tom="piscina">Pago</Selo>
              </li>
            ))}
          </ul>
        </Secao>
      ) : null}
    </>
  );
}

const cartao = "flex flex-col gap-3 rounded-3xl border border-borda bg-white p-5";
const linha = "flex min-h-11 items-center gap-3 rounded-2xl border border-borda bg-white px-4 py-2";

function Quem({ de, para }: { de: string; para: string }) {
  return (
    // Um embaixo do outro, com o nome inteiro (quebra a linha se for grande).
    <span className="flex min-w-0 flex-1 flex-col font-semibold [overflow-wrap:anywhere]">
      <span>{de}</span>
      <span className="flex items-start gap-2">
        <ArrowRight aria-label="para" className="mt-1 size-4 shrink-0 text-texto-3" />
        <span className="min-w-0">{para}</span>
      </span>
    </span>
  );
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mb-8 flex flex-col gap-3">
      <h2 className="text-xl font-bold">{titulo}</h2>
      {children}
    </section>
  );
}
