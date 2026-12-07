import { createFileRoute } from "@tanstack/react-router";
import { Gift } from "lucide-react";
import { useState } from "react";
import { Aviso, Carregando, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { dataHora } from "@/features/admin/formatos";
import { Numero, Secao, TabelaCompras } from "@/features/admin/pecas";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useCortesia, useViagemAdmin } from "@/lib/consultas";
import { diaEHora, periodo } from "@/lib/datas";
import { emLista, nomeDoMeio, nomeDoTipo } from "@/lib/configuracao";
import { reais } from "@/lib/dinheiro";
import type { DetalheViagemAdmin, Passe } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** Uma viagem: plano, pessoas, uso, compras e o Passe de cortesia. */
export const Route = createFileRoute("/admin/viagens/$id")({ component: Viagem });

const NOME_PASSE: Record<Passe, string> = { viagem: "Passe Viagem", galera: "Passe Galera" };

function Viagem() {
  const { id } = Route.useParams();
  const viagem = useViagemAdmin(id);
  return (
    <div className="flex flex-col gap-8">
      <Voltar to="/admin/viagens" rotulo="Viagens" />
      {viagem.isError ? <Aviso>{mensagemErro(viagem.error)}</Aviso> : !viagem.data ? <Carregando /> : <Detalhe v={viagem.data} />}
    </div>
  );
}

function Detalhe({ v }: { v: DetalheViagemAdmin }) {
  return (
    <>
      <div className="flex flex-col items-start gap-2">
        <div className="flex flex-wrap gap-2">
          <Selo tom={v.plano.origem === "gratuito" ? "areia" : "piscina"}>{v.plano.nome}</Selo>
          {v.esperandoPasse ? <Selo tom="sol">Esperando o Passe</Selo> : null}
          {!v.ativa ? <Selo tom="areia">Já acabou</Selo> : null}
        </div>
        <h1 className="font-display text-4xl leading-tight">{v.nome}</h1>
        <p className="text-lg text-texto-2">
          {v.destino} · {periodo(v.dataIda, v.dataVolta)} · criada em {dataHora(v.criadoEm)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Numero rotulo="Pessoas" valor={v.membros.length} apoio={`Até ${v.plano.membros} no plano`} />
        <Numero rotulo="Despesas" valor={v.uso.despesas} />
        <Numero rotulo="Fotos" valor={v.uso.fotos} />
        <Numero rotulo="Desafios" valor={v.uso.desafios} />
        <Numero rotulo="Notas fiscais" valor={v.uso.notas} />
      </div>

      {v.cortesias.length ? <Cortesia v={v} /> : null}

      <Secao titulo="Quem vai">
        <ul className="flex flex-col divide-y divide-borda rounded-3xl border border-borda bg-white">
          {v.membros.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3">
              <span className="font-semibold">{m.nome ?? "Sem nome"}</span>
              <span className="text-sm text-texto-3">{m.email}</span>
              {m.papel === "organizador" ? <Selo tom="coral">Organiza</Selo> : null}
              <span className="ml-auto text-sm text-texto-3">entrou em {dataHora(m.entrouEm)}</span>
            </li>
          ))}
        </ul>
      </Secao>

      {v.configuracao ? <Configuracao c={v.configuracao} /> : null}

      <Secao titulo="Compras">
        <TabelaCompras compras={v.compras} comViagem={false} />
      </Secao>
    </>
  );
}

/** Dá um Passe de presente (parceria, suporte, divulgação). Fica registrado com o motivo e fora da receita. */
function Cortesia({ v }: { v: DetalheViagemAdmin }) {
  const cortesia = useCortesia(v.id);
  const [passe, setPasse] = useState<Passe>(v.cortesias.at(-1)!);
  const [motivo, setMotivo] = useState("");
  const [enviou, setEnviou] = useState(false);
  const erroMotivo = motivo.trim().length < 3 ? "Conte o motivo da cortesia." : undefined;
  return (
    <Secao titulo="Passe de cortesia">
      <form
        noValidate
        className="flex flex-col gap-4 rounded-3xl border border-borda bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          setEnviou(true);
          if (erroMotivo) return;
          cortesia.mutate({ passe, motivo: motivo.trim() }, { onSuccess: () => setMotivo("") });
        }}
      >
        <p className="text-texto-2">Libera o Passe na viagem sem cobrar. A galera recebe o aviso, e a cortesia fica registrada com o motivo, fora da receita.</p>
        <div role="radiogroup" aria-label="Qual Passe" className="flex flex-wrap gap-2">
          {v.cortesias.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={passe === p}
              onClick={() => setPasse(p)}
              className={cn("min-h-11 rounded-full border px-4 font-semibold", passe === p ? "border-piscina bg-piscina-claro text-tinta-piscina" : "border-borda bg-white hover:border-borda-forte")}
            >
              {NOME_PASSE[p]}
            </button>
          ))}
        </div>
        <label className="flex flex-col gap-2">
          <span className="font-semibold">Motivo</span>
          <input
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            maxLength={200}
            placeholder="Ex.: parceria com criador de conteúdo"
            aria-invalid={enviou && !!erroMotivo}
            className="h-12 rounded-2xl border border-borda-forte bg-white px-4 outline-none focus:border-grafite"
          />
          {enviou && erroMotivo ? <span className="text-sm font-semibold text-link">{erroMotivo}</span> : null}
        </label>
        <Aviso>{cortesia.isError ? mensagemErro(cortesia.error) : null}</Aviso>
        <Button type="submit" variant="piscina" className="self-start" disabled={cortesia.isPending}>
          <Gift aria-hidden /> Dar o {NOME_PASSE[passe]}
        </Button>
      </form>
    </Secao>
  );
}

/** Destinos, acomodação e locomoção (2.1). */
function Configuracao({ c }: { c: NonNullable<DetalheViagemAdmin["configuracao"]> }) {
  const pend = (p: boolean) => (p ? <Selo tom="sol">Pendente</Selo> : null);
  return (
    <Secao titulo="Configuração">
      <dl className="flex flex-col divide-y divide-borda rounded-3xl border border-borda bg-white">
        <div className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3">
          <dt className="w-32 font-semibold">Destinos</dt>
          <dd className="flex-1">{c.destinos.length ? c.destinos.join(" · ") : "Ainda não escolhidos na lista"}</dd>
          {pend(c.pendencias.destinos)}
        </div>
        <div className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3">
          <dt className="w-32 font-semibold">Acomodação</dt>
          <dd className="flex flex-1 flex-col gap-1">
            {c.acomodacoes.length
              ? c.acomodacoes.map((a) => (
                  <span key={a.id}>
                    {nomeDoTipo(a.tipo)}: {a.nome} <span className="text-sm text-texto-3">({a.endereco})</span>
                    {a.aluguelValor ? <span className="text-sm text-texto-3"> · {reais(a.aluguelValor)} {a.aluguelParcelas > 1 ? `em ${a.aluguelParcelas}x` : "à vista"}</span> : null}
                  </span>
                ))
              : c.semAcomodacao
                ? "Ninguém precisa"
                : "A definir"}
          </dd>
          {pend(c.pendencias.acomodacao)}
        </div>
        <div className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3">
          <dt className="w-32 font-semibold">Locomoção</dt>
          <dd className="flex flex-1 flex-col gap-1">
            <span>{c.locomocao.modo === null ? "A definir" : c.locomocao.modo === "cada_um" ? "Cada um por si" : emLista(c.locomocao.meios.map(nomeDoMeio))}</span>
            {c.trechos.map((t, i) => (
              <span key={i} className="text-sm text-texto-3">
                {nomeDoMeio(t.tipo)}
                {t.descricao ? ` · ${t.descricao}` : ""} · {diaEHora(t.saidaData, t.saidaHora)}
              </span>
            ))}
          </dd>
          {pend(c.pendencias.locomocao)}
        </div>
      </dl>
    </Secao>
  );
}
