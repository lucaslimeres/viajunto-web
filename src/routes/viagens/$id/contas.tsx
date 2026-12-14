import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { ArrowRightLeft, CheckCircle2, ChevronRight, FileSpreadsheet, FileText, PiggyBank, Plus, ScanLine, Users } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando, Confirmar, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { AbasViagem } from "@/features/viagens/abas";
import { IconeCategoria } from "@/features/viagens/contas";
import { ErroOuPlano } from "@/features/viagens/planos";
import { Voltar } from "@/features/viagens/voltar";
import { baixarArquivo, mensagemErro } from "@/lib/api";
import { useContas, usePagamento } from "@/lib/consultas";
import { quando } from "@/lib/datas";
import { formaDivisao, reais, reaisCurto } from "@/lib/dinheiro";
import { useSessao } from "@/lib/sessao-contexto";
import type { AcertoFeito, Contas, ResumoDespesa } from "@/lib/tipos";

/** Contas da viagem: total, meu saldo e as despesas. Igual à aba Contas do app. */
export const Route = createFileRoute("/viagens/$id/contas")({
  component: () => (
    <AreaLogada>
      <TelaContas />
    </AreaLogada>
  ),
});

function TelaContas() {
  const { id } = Route.useParams();
  const contas = useContas(id);
  const topo = (
    <>
      <Voltar to="/viagens" rotulo="Suas viagens" />
      <AbasViagem id={id} atual="contas" />
    </>
  );
  if (contas.isError)
    return (
      <Pagina>
        {topo}
        <Aviso>{mensagemErro(contas.error)}</Aviso>
      </Pagina>
    );
  if (!contas.data) return <Carregando />;
  const c = contas.data;

  return (
    <Pagina>
      {topo}
      <section className="mb-6 flex flex-col gap-1 rounded-3xl bg-noite p-6 text-areia sm:p-8">
        <p className="font-semibold text-lavanda">Total da viagem</p>
        <p className="font-display text-5xl leading-tight">{reaisCurto(c.total)}</p>
        <p className="text-lavanda">{c.pessoas > 1 ? `${reais(c.porPessoa)} por pessoa · ${c.pessoas} pessoas` : "Só você por enquanto"}</p>
      </section>

      <MeuSaldo viagemId={id} contas={c} />

      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <Button asChild tamanho="grande">
          <Link to="/viagens/$id/despesa" params={{ id }} search={{}}>
            <Plus aria-hidden /> Nova despesa
          </Link>
        </Button>
        <Button asChild tamanho="grande" variant="grafite">
          <Link to="/viagens/$id/ler-nota" params={{ id }}>
            <ScanLine aria-hidden /> Ler nota fiscal
          </Link>
        </Button>
      </div>
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <Link to="/viagens/$id/cofrinho" params={{ id }} className="flex min-h-11 items-center gap-3 rounded-3xl border border-borda bg-white px-4 py-3 hover:border-borda-forte">
          <PiggyBank aria-hidden className="size-5 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block font-bold">Cofrinho</span>
            <span className="block text-sm text-texto-3">
              {c.cofrinho ? `${reais(c.cofrinho.disponivel)} para gastar · a galera deu ${reais(c.cofrinho.dado)}` : "O dinheiro que a galera junta antes de gastar"}
            </span>
          </span>
          <ChevronRight aria-hidden className="size-5 text-texto-3" />
        </Link>
        <Link to="/viagens/$id/grupos" params={{ id }} className="flex min-h-11 items-center gap-3 rounded-3xl border border-borda bg-white px-4 py-3 hover:border-borda-forte">
          <Users aria-hidden className="size-5 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block font-bold">Grupos de consumo</span>
            <span className="block text-sm text-texto-3">Quem bebe, quem come carne… para dividir só entre eles</span>
          </span>
          <ChevronRight aria-hidden className="size-5 text-texto-3" />
        </Link>
      </div>

      <Relatorio viagemId={id} />

      {c.acertos?.length ? <AcertosFeitos viagemId={id} lista={c.acertos} /> : null}

      <h2 className="mb-3 text-xl font-bold">Despesas ({c.despesas.length})</h2>
      {c.despesas.length ? (
        <ul className="flex flex-col gap-3">
          {c.despesas.map((d) => (
            <li key={d.id}>
              <LinhaDespesa viagemId={id} despesa={d} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-texto-3">Nenhuma despesa ainda. Pagou o mercado? Lê a nota fiscal ou lança aqui, e o Viajunto divide.</p>
      )}
    </Pagina>
  );
}

function MeuSaldo({ viagemId, contas: c }: { viagemId: string; contas: Contas }) {
  const temAcerto = c.devo.length > 0 || c.recebo > 0 || c.paraConfirmar > 0;
  return (
    <section aria-label="Seu saldo" className="mb-6 flex flex-col items-start gap-3 rounded-3xl border border-borda bg-white p-5">
      {c.devo.map((d) => (
        <div key={d.para.id} className="flex flex-col items-start gap-1">
          <p className="text-lg font-bold">
            Você deve {reais(d.valor)} para {d.para.nome}
          </p>
          {d.situacao === "aguardando" ? <Selo tom="piscina">Esperando {d.para.nome} confirmar o Pix</Selo> : null}
        </div>
      ))}
      {c.recebo > 0 ? <p className="text-lg font-bold">Você tem {reais(c.recebo)} a receber</p> : null}
      {c.paraConfirmar > 0 ? <Selo>{c.paraConfirmar === 1 ? "1 Pix para você confirmar" : `${c.paraConfirmar} Pix para você confirmar`}</Selo> : null}
      {!temAcerto ? <p className="text-lg font-bold">{c.total > 0 ? "Contas zeradas! Amizade preservada." : "Nada para acertar ainda."}</p> : null}
      {temAcerto || c.total > 0 ? (
        <Button asChild variant="piscina">
          <Link to="/viagens/$id/acerto" params={{ id: viagemId }}>
            <ArrowRightLeft aria-hidden /> {c.devo.some((d) => d.situacao === "pendente") ? "Acertar via Pix" : "Ver o acerto"}
          </Link>
        </Button>
      ) : null}
    </section>
  );
}

/** Os Pix já confirmados (decisão 41). Desfazer devolve o valor para as contas. Igual ao app. */
function AcertosFeitos({ viagemId, lista }: { viagemId: string; lista: AcertoFeito[] }) {
  const { reverter } = usePagamento(viagemId);
  const { usuario } = useSessao();
  const nome = (p: AcertoFeito["de"]) => (p.id === usuario?.id ? "Você" : p.nome);
  const para = (p: AcertoFeito["para"]) => (p.id === usuario?.id ? "você" : p.nome);
  return (
    <section aria-labelledby="acertos" className="mb-8">
      <h2 id="acertos" className="mb-3 text-xl font-bold">
        Acertos feitos ({lista.length})
      </h2>
      <ul className="flex flex-col gap-3">
        {lista.map((a) => (
          <li key={a.id} className="flex items-center gap-3 rounded-2xl border border-borda bg-white px-4 py-3">
            <CheckCircle2 aria-hidden className="size-6 shrink-0 text-tinta-piscina" />
            <span className="min-w-0 flex-1">
              <span className="block [overflow-wrap:anywhere] font-bold">
                {nome(a.de)} pagou {para(a.para)}
              </span>
              <span className="block text-sm text-texto-3">
                {reais(a.valor)} · {quando(a.confirmadoEm)}
              </span>
            </span>
            {a.podeReverter ? (
              <Confirmar
                titulo="Desfazer esse acerto?"
                texto={`${nome(a.de)} → ${para(a.para)}, ${reais(a.valor)}. O valor volta para as contas e a transferência aparece de novo no acerto.`}
                confirmar="Desfazer"
                aoConfirmar={() => reverter.mutate(a.id)}
                gatilho={
                  <Button variant="texto" disabled={reverter.isPending} aria-label={`Desfazer o acerto de ${reais(a.valor)} de ${nome(a.de)} para ${para(a.para)}`}>
                    Desfazer
                  </Button>
                }
              />
            ) : null}
          </li>
        ))}
      </ul>
      <Aviso>{reverter.isError ? mensagemErro(reverter.error) : null}</Aviso>
    </section>
  );
}

function LinhaDespesa({ viagemId, despesa: d }: { viagemId: string; despesa: ResumoDespesa }) {
  const conteudo = (
    <>
      <IconeCategoria categoria={d.categoria} />
      <span className="min-w-0 flex-1">
        <span className="block min-w-0 [overflow-wrap:anywhere] font-bold">{d.descricao}</span>
        <span className="block text-sm text-texto-3">
          {d.categoriaNome ? `${d.categoriaNome} · ` : ""}{d.cofrinho ? (d.cofrinho >= d.valor ? "Saiu do cofrinho" : `${d.pagoPor.nome} pagou e ${reais(d.cofrinho)} saiu do cofrinho`) : `${d.pagoPor.nome} pagou`} · {formaDivisao(d)}
        </span>
      </span>
      <span className="text-right">
        <span className="block font-bold">{reais(d.valor)}</span>
        <span className="block text-sm text-texto-3">{d.minhaParte > 0 ? `sua parte ${reais(d.minhaParte)}` : "fora da sua conta"}</span>
      </span>
    </>
  );
  const caixa = "flex items-center gap-3 rounded-2xl border border-borda bg-white px-4 py-3";
  if (!d.podeEditar) return <div className={caixa}>{conteudo}</div>;
  return (
    <Link to="/viagens/$id/despesa" params={{ id: viagemId }} search={{ despesaId: d.id }} aria-label={`Editar ${d.descricao}, ${reais(d.valor)}`} className={`${caixa} hover:border-borda-forte`}>
      {conteudo}
    </Link>
  );
}

/**
 * O relatório da viagem (despesas, totais por categoria e por pessoa, acerto e lista de compras),
 * que a API monta em PDF ou Excel. Nos planos pagos; no Gratuito, a API diz e o "Ver planos" aparece.
 */
function Relatorio({ viagemId }: { viagemId: string }) {
  const baixar = useMutation({
    mutationFn: async (formato: "pdf" | "xlsx") => {
      const { arquivo, nome } = await baixarArquivo(`/viagens/${encodeURIComponent(viagemId)}/relatorio?formato=${formato}`, `viajunto-relatorio.${formato}`);
      const url = URL.createObjectURL(arquivo);
      const a = document.createElement("a");
      a.href = url;
      a.download = nome;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
  });
  return (
    <section aria-labelledby="relatorio" className="mb-8 flex flex-col gap-3 rounded-3xl border border-borda bg-white p-5">
      <div>
        <h2 id="relatorio" className="font-bold">Relatório da viagem</h2>
        <p className="text-sm text-texto-3">Despesas, totais por categoria e por pessoa, o acerto e a lista de compras.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="contorno" tamanho="pequeno" disabled={baixar.isPending} onClick={() => baixar.mutate("pdf")}>
          <FileText aria-hidden /> Baixar PDF
        </Button>
        <Button variant="contorno" tamanho="pequeno" disabled={baixar.isPending} onClick={() => baixar.mutate("xlsx")}>
          <FileSpreadsheet aria-hidden /> Baixar Excel
        </Button>
      </div>
      <ErroOuPlano erro={baixar.error} viagemId={viagemId} />
    </section>
  );
}
