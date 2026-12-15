import { Link } from "@tanstack/react-router";
import { Undo2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Aviso, ConfirmarComTexto, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { mensagemErro } from "@/lib/api";
import { useCancelarAssinaturaAdmin, useCancelarCompraAdmin } from "@/lib/consultas";
import { reais } from "@/lib/dinheiro";
import { dataHora } from "./formatos";
import type { AssinaturaAdmin, CompraAdmin } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** Um número grande com o rótulo e, se tiver, um apoio embaixo. */
export function Numero({ rotulo, valor, apoio }: { rotulo: string; valor: ReactNode; apoio?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-5">
      <p className="text-sm font-semibold text-texto-3">{rotulo}</p>
      <p className="font-display text-3xl leading-tight">{valor}</p>
      {apoio ? <p className="text-sm text-texto-3">{apoio}</p> : null}
    </div>
  );
}

export function Secao({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

const diaMes = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/**
 * Barras por dia (uma série só, então sem legenda: o título diz o que é). Passar o mouse ou o
 * foco mostra o dia e o número; a tabela por trás serve para leitor de tela.
 */
export function BarrasPorDia({ titulo, dados }: { titulo: string; dados: { dia: string; valor: number }[] }) {
  const [ativo, setAtivo] = useState<number | null>(null);
  const maximo = Math.max(1, ...dados.map((d) => d.valor));
  const total = dados.reduce((t, d) => t + d.valor, 0);
  const marcado = ativo === null ? null : dados[ativo];
  return (
    <figure className="flex flex-col gap-3 rounded-3xl border border-borda bg-white p-5">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-bold">{titulo}</span>
        <span className="text-sm text-texto-3" aria-live="polite">
          {marcado ? `${diaMes(marcado.dia)}: ${marcado.valor}` : `${total} nos últimos 30 dias`}
        </span>
      </figcaption>
      <div className="relative flex h-32 items-end gap-[2px] border-b border-borda" aria-hidden onMouseLeave={() => setAtivo(null)}>
        {dados.map((d, i) => (
          <div key={d.dia} className="flex h-full flex-1 items-end" onMouseEnter={() => setAtivo(i)}>
            <div
              className={cn("w-full rounded-t-[4px] bg-coral", ativo !== null && ativo !== i && "opacity-40")}
              style={{ height: d.valor ? `${Math.max(3, (d.valor / maximo) * 100)}%` : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs text-texto-3" aria-hidden>
        <span>{dados[0] ? diaMes(dados[0].dia) : ""}</span>
        <span>máx. {maximo}</span>
        <span>{dados.at(-1) ? diaMes(dados.at(-1)!.dia) : ""}</span>
      </div>
      <table className="sr-only">
        <caption>{titulo} por dia</caption>
        <tbody>
          {dados.map((d) => (
            <tr key={d.dia}>
              <th scope="row">{diaMes(d.dia)}</th>
              <td>{d.valor}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

const METODO: Record<CompraAdmin["metodo"], string> = { pix: "Pix", cartao: "Cartão", loja: "Loja", cortesia: "Cortesia" };
const LOJA = { apple: "App Store", google: "Google Play" } as const;
const forma = (c: Pick<CompraAdmin, "metodo" | "loja">) => (c.metodo === "loja" && c.loja ? LOJA[c.loja] : METODO[c.metodo]);

/** Como a compra foi cancelada, embaixo do selo. */
function comoFoiCancelada(x: NonNullable<CompraAdmin["cancelamento"]>) {
  const onde = x.estorno === "na_loja" ? "Passe tirado; o reembolso é com a Apple" : x.estorno === "processando" ? "Estorno em processamento" : x.estorno === "estornado" ? "Estornada" : "Tirada da viagem";
  return x.pelaEquipe ? `${onde}. Pela equipe${x.motivo ? `: ${x.motivo}` : ""}` : `${onde}. A pedido de quem comprou`;
}

/** O que a confirmação diz em cada forma de pagar: o dinheiro volta (ou não) por onde a compra foi paga. */
function textosDoCancelamento(c: CompraAdmin, quem: string) {
  const perde = c.viagem ? ` e ${c.viagem.nome} perde o ${c.nome}` : c.viagem === undefined ? ` e a viagem perde o ${c.nome}` : "";
  if (c.metodo === "cortesia") return { titulo: "Tirar a cortesia?", texto: `O ${c.nome} de cortesia sai da viagem. Não dá para desfazer.`, confirmar: "Tirar a cortesia" };
  if (c.metodo === "loja" && c.loja === "apple")
    return {
      titulo: `Cancelar o ${c.nome}?`,
      texto: `O Passe sai da viagem, mas a Apple não deixa a gente devolver o dinheiro: ${quem} pede o reembolso em reportaproblem.apple.com (a gente avisa por e-mail). Não dá para desfazer.`,
      confirmar: "Cancelar o Passe",
    };
  const por = c.metodo === "loja" ? "pelo Google Play" : "pela Pagar.me";
  return { titulo: `Cancelar e estornar ${reais(c.valor)}?`, texto: `O valor volta inteiro para ${quem} ${por}${perde}. Não dá para desfazer.`, confirmar: "Cancelar e estornar" };
}

const SITUACAO: Record<CompraAdmin["situacao"], { texto: string; tom: "piscina" | "sol" | "coral" | "areia" }> = {
  paga: { texto: "Paga", tom: "piscina" },
  aguardando: { texto: "Aguardando", tom: "sol" },
  falhou: { texto: "Falhou", tom: "coral" },
  expirada: { texto: "Expirada", tom: "areia" },
  estornada: { texto: "Estornada", tom: "coral" },
};

/** As compras de Passe, com a viagem (quando `comViagem`), quem comprou e a situação. */
export function TabelaCompras({ compras, comViagem = true }: { compras: CompraAdmin[]; comViagem?: boolean }) {
  const cancelar = useCancelarCompraAdmin();
  if (!compras.length) return <p className="text-texto-3">Nenhuma compra por aqui.</p>;
  return (
    <>
      <Aviso>{cancelar.isError ? mensagemErro(cancelar.error) : null}</Aviso>
      {/* `relative`: o "Ações" só para leitor de tela fica dentro da rolagem, sem alargar a página. */}
      <div className="relative overflow-x-auto rounded-3xl border border-borda bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-borda text-texto-3">
            <tr>
              <th className="px-4 py-3 font-semibold">Quando</th>
              <th className="px-4 py-3 font-semibold">Passe</th>
              {comViagem ? <th className="px-4 py-3 font-semibold">Viagem</th> : null}
              <th className="px-4 py-3 font-semibold">Quem</th>
              <th className="px-4 py-3 font-semibold">Forma</th>
              <th className="px-4 py-3 text-right font-semibold">Valor</th>
              <th className="px-4 py-3 font-semibold">Situação</th>
              <th className="px-4 py-3 font-semibold">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {compras.map((c) => (
              <tr key={c.id} className="border-b border-borda last:border-0">
                <td className="px-4 py-3 whitespace-nowrap">{dataHora(c.criadoEm)}</td>
                <td className="px-4 py-3">{c.nome}</td>
                {comViagem ? (
                  <td className="px-4 py-3">
                    {c.viagem ? (
                      <Link to="/admin/viagens/$id" params={{ id: c.viagem.id }} className="font-semibold text-link hover:underline">
                        {c.viagem.nome}
                      </Link>
                    ) : (
                      <span className="text-texto-3">Apagada</span>
                    )}
                  </td>
                ) : null}
                <td className="px-4 py-3">{c.comprador ? (c.comprador.nome ?? c.comprador.email) : <span className="text-texto-3">Conta apagada</span>}</td>
                <td className="px-4 py-3" title={c.observacao ?? undefined}>
                  {forma(c)}
                  {c.observacao ? <span className="block text-xs text-texto-3">{c.observacao}</span> : null}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">{reais(c.valor)}</td>
                <td className="px-4 py-3">
                  <Selo tom={SITUACAO[c.situacao].tom}>{c.cancelamento?.estorno === "na_loja" ? "Cancelada" : SITUACAO[c.situacao].texto}</Selo>
                  {c.cancelamento ? <span className="mt-1 block max-w-56 text-xs text-texto-3">{comoFoiCancelada(c.cancelamento)}</span> : null}
                </td>
                <td className="px-4 py-3 text-right">
                  {c.podeCancelar ? (
                    <ConfirmarComTexto
                      {...textosDoCancelamento(c, quemComprou(c))}
                      rotulo="Motivo (fica no painel e vai no e-mail para quem comprou)"
                      placeholder="Ex.: cobrança em duplicidade."
                      minimo={3}
                      aoConfirmar={(motivo) => cancelar.mutate({ compraId: c.id, motivo })}
                      gatilho={
                        <Button variant="perigo" tamanho="pequeno" disabled={cancelar.isPending} aria-label={`Cancelar o ${c.nome} de ${quemComprou(c)}`}>
                          <Undo2 aria-hidden /> Cancelar
                        </Button>
                      }
                    />
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

const quemComprou = (c: CompraAdmin) => (c.comprador ? (c.comprador.nome ?? c.comprador.email) : "quem comprou");

const ORIGEM: Record<AssinaturaAdmin["origem"], string> = { pagarme: "Cartão", apple: "App Store", google: "Google Play" };
const dia = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });

/** O selo de cada Assinatura: valendo, atrasada, sem renovar ou terminada. */
function seloDaAssinatura(a: AssinaturaAdmin): { texto: string; tom: "piscina" | "sol" | "coral" | "areia" } {
  if (!a.vigente) return a.cancelamento?.estorno ? { texto: "Estornada", tom: "coral" } : { texto: "Terminada", tom: "areia" };
  if (a.situacao === "cancelada") return { texto: "Sem renovar", tom: "sol" };
  if (a.situacao === "atrasada") return { texto: "Atrasada", tom: "coral" };
  return { texto: "Ativa", tom: "piscina" };
}

/**
 * As Assinaturas do mês (decisão 44), com o cancelar da equipe: só a renovação (vale até o fim do
 * período) ou agora, com o estorno da última cobrança. A da App Store, só quem assina cancela.
 */
export function TabelaAssinaturas({ assinaturas }: { assinaturas: AssinaturaAdmin[] }) {
  const cancelar = useCancelarAssinaturaAdmin();
  if (!assinaturas.length) return <p className="text-texto-3">Nenhuma Assinatura neste mês.</p>;
  return (
    <>
      <Aviso>{cancelar.isError ? mensagemErro(cancelar.error) : null}</Aviso>
      {/* `relative`: o "Ações" só para leitor de tela fica dentro da rolagem, sem alargar a página. */}
      <div className="relative overflow-x-auto rounded-3xl border border-borda bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-borda text-texto-3">
            <tr>
              <th className="px-4 py-3 font-semibold">Desde</th>
              <th className="px-4 py-3 font-semibold">Plano</th>
              <th className="px-4 py-3 font-semibold">Quem</th>
              <th className="px-4 py-3 font-semibold">Forma</th>
              <th className="px-4 py-3 text-right font-semibold">Valor</th>
              <th className="px-4 py-3 font-semibold">Situação</th>
              <th className="px-4 py-3 font-semibold">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {assinaturas.map((a) => {
              const quem = a.assinante ? (a.assinante.nome ?? a.assinante.email) : "Conta apagada";
              const selo = seloDaAssinatura(a);
              const por = a.origem === "google" ? "pelo Google Play" : "pela Pagar.me";
              return (
                <tr key={a.id} className="border-b border-borda last:border-0">
                  <td className="px-4 py-3 whitespace-nowrap">{dia(a.criadoEm)}</td>
                  <td className="px-4 py-3">{a.nome}</td>
                  <td className="px-4 py-3">{quem}</td>
                  <td className="px-4 py-3">{ORIGEM[a.origem]}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">{reais(a.valor)}</td>
                  <td className="px-4 py-3">
                    <Selo tom={selo.tom}>{selo.texto}</Selo>
                    <span className="mt-1 block max-w-56 text-xs text-texto-3">
                      {a.vigente ? `Vale até ${dia(a.valeAte)}` : `Terminou em ${dia(a.valeAte)}`}
                      {a.cancelamento?.motivo ? `. Pela equipe: ${a.cancelamento.motivo}` : ""}
                    </span>
                    {a.aviso ? <span className="mt-1 block max-w-56 text-xs text-texto-3">{a.aviso}</span> : null}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-end gap-2">
                      {a.podeCancelar.renovacao ? (
                        <ConfirmarComTexto
                          titulo="Parar a renovação?"
                          texto={`A ${a.nome} de ${quem} não cobra mais e continua valendo até ${dia(a.valeAte)}. A gente avisa por e-mail.`}
                          rotulo="Motivo (fica no painel e vai no e-mail para quem assina)"
                          placeholder="Ex.: pedido pelo suporte."
                          confirmar="Parar a renovação"
                          minimo={3}
                          tom="grafite"
                          aoConfirmar={(motivo) => cancelar.mutate({ id: a.id, motivo, quando: "renovacao" })}
                          gatilho={
                            <Button variant="contorno" tamanho="pequeno" disabled={cancelar.isPending} aria-label={`Parar a renovação da ${a.nome} de ${quem}`}>
                              Parar a renovação
                            </Button>
                          }
                        />
                      ) : null}
                      {a.podeCancelar.agora ? (
                        <ConfirmarComTexto
                          titulo={`Cancelar agora e estornar ${reais(a.valor)}?`}
                          texto={`A ${a.nome} de ${quem} termina agora, e a última cobrança volta inteira ${por}. As viagens que essa pessoa organiza voltam para o plano de antes. Não dá para desfazer.`}
                          rotulo="Motivo (fica no painel e vai no e-mail para quem assina)"
                          placeholder="Ex.: cobrança indevida."
                          confirmar="Cancelar e estornar"
                          minimo={3}
                          aoConfirmar={(motivo) => cancelar.mutate({ id: a.id, motivo, quando: "agora" })}
                          gatilho={
                            <Button variant="perigo" tamanho="pequeno" disabled={cancelar.isPending} aria-label={`Cancelar e estornar a ${a.nome} de ${quem}`}>
                              <Undo2 aria-hidden /> Cancelar
                            </Button>
                          }
                        />
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
