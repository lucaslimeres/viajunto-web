import { createFileRoute, Link } from "@tanstack/react-router";
import { Bus, Car, ChevronRight, ExternalLink, Pencil, Plane, Plus, TrainFront, TramFront } from "lucide-react";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Escolha, Marcar } from "@/features/viagens/escolha";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { emLista, MEIOS, nomeDoMeio, temTrecho } from "@/lib/configuracao";
import { useDefinirLocomocao, useLocomocao } from "@/lib/consultas";
import { diaEHora } from "@/lib/datas";
import type { Locomocao, MeioComTrecho, MeioLocomocao, ModoLocomocao } from "@/lib/tipos";

/** Como a galera vai (2.1): cada um por si, ou os meios com as saídas e chegadas. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/locomocao")({
  component: () => (
    <AreaLogada>
      <TelaLocomocao />
    </AreaLogada>
  ),
});

const ICONES: Record<MeioLocomocao, typeof Bus> = { onibus: Bus, trem: TrainFront, metro: TramFront, aviao: Plane, carro: Car };

function TelaLocomocao() {
  const { id } = Route.useParams();
  const consulta = useLocomocao(id);
  const [editando, setEditando] = useState(false);
  const l = consulta.data;
  return (
    <Pagina>
      <Voltar to="/viagens/$id" params={{ id }} rotulo="Viagem" />
      <h1 className="font-display mb-3 text-4xl leading-tight">Locomoção</h1>
      {consulta.isError ? (
        <Aviso>{mensagemErro(consulta.error)}</Aviso>
      ) : !l ? (
        <Carregando />
      ) : editando || (l.podeEditar && l.modo === null) ? (
        <Definir viagemId={id} l={l} aoSalvar={() => setEditando(false)} />
      ) : (
        <Resumo viagemId={id} l={l} aoEditar={() => setEditando(true)} />
      )}
    </Pagina>
  );
}

function Definir({ viagemId, l, aoSalvar }: { viagemId: string; l: Locomocao; aoSalvar: () => void }) {
  const definir = useDefinirLocomocao(viagemId);
  const [modo, setModo] = useState<ModoLocomocao>(l.modo ?? "definida");
  const [meios, setMeios] = useState<MeioLocomocao[]>(l.meios);
  const [enviou, setEnviou] = useState(false);
  const saem = l.meios.filter((m) => temTrecho(m) && (modo === "cada_um" || !meios.includes(m)) && l.trechos.some((t) => t.tipo === m));
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setEnviou(true);
        if (modo === "definida" && !meios.length) return;
        definir.mutate({ modo, meios: modo === "cada_um" ? [] : meios }, { onSuccess: aoSalvar });
      }}
      className="flex flex-col gap-6"
    >
      <p className="text-texto-2">Ainda não sabem? Dá para voltar aqui quando decidirem.</p>
      <Escolha
        rotulo="Como a galera vai"
        opcoes={[
          { valor: "definida", titulo: "Vamos juntos" },
          { valor: "cada_um", titulo: "Cada um por si" },
        ]}
        valor={modo}
        aoMudar={setModo}
      />
      {modo === "definida" ? (
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-2 font-bold text-grafite">De quê? Pode marcar mais de um.</legend>
          {MEIOS.map((m) => (
            <Marcar
              key={m.valor}
              rotulo={m.titulo}
              ajuda={m.valor === "carro" ? "Abre os Carros aqui na Locomoção, para ver quem vai com quem." : "Com dia e horário de saída e o link da passagem."}
              valor={meios.includes(m.valor)}
              aoMudar={(v) => setMeios((atual) => (v ? [...atual, m.valor] : atual.filter((x) => x !== m.valor)))}
            />
          ))}
          {enviou && !meios.length ? (
            <p role="alert" className="mt-1 text-sm font-semibold text-[#7A2412]">
              Escolha pelo menos um meio de transporte.
            </p>
          ) : null}
        </fieldset>
      ) : (
        <p className="rounded-2xl bg-areia px-4 py-3 text-texto-2">Cada um vê como chega. A viagem não mostra nada de locomoção.</p>
      )}
      {saem.length ? <p className="rounded-2xl bg-sol-claro px-4 py-3 text-grafite">Os horários de {emLista(saem.map((m) => nomeDoMeio(m).toLowerCase()))} já cadastrados vão sair.</p> : null}
      <Aviso>{definir.isError ? mensagemErro(definir.error) : null}</Aviso>
      <Button type="submit" tamanho="grande" disabled={definir.isPending}>
        {definir.isPending ? "Salvando…" : "Salvar"}
      </Button>
    </form>
  );
}

function Resumo({ viagemId, l, aoEditar }: { viagemId: string; l: Locomocao; aoEditar: () => void }) {
  const comTrecho = l.meios.filter(temTrecho);
  return (
    <>
      <p className="mb-8 text-texto-2">
        {l.modo === null ? "Ainda a definir. Quem organiza vai preencher aqui." : l.modo === "cada_um" ? "Cada um por si: cada um vê como chega." : `A galera vai de ${emLista(l.meios.map((m) => nomeDoMeio(m).toLowerCase()))}.`}
      </p>
      {l.podeEditar ? (
        <Button variant="contorno" onClick={aoEditar} className="mb-8">
          <Pencil aria-hidden /> Mudar a locomoção
        </Button>
      ) : null}
      <div className="flex flex-col gap-8">
        {comTrecho.map((m) => (
          <Meio key={m} viagemId={viagemId} meio={m} l={l} />
        ))}
        {/* Os Carros ficam aqui: com o carro na locomoção, ou enquanto ela não foi definida. */}
        {l.modo === null || l.meios.includes("carro") ? (
          <Link to="/viagens/$id/carros" params={{ id: viagemId }} className="flex min-h-11 items-center gap-3 rounded-3xl border border-borda bg-white p-4 hover:border-borda-forte">
            <Car aria-hidden className="size-6" />
            <span className="flex-1">
              <span className="block font-bold">Carros</span>
              <span className="block text-sm text-texto-3">Quem vai em qual carro</span>
            </span>
            <ChevronRight aria-hidden className="size-5" />
          </Link>
        ) : null}
      </div>
    </>
  );
}

function Meio({ viagemId, meio, l }: { viagemId: string; meio: MeioComTrecho; l: Locomocao }) {
  const Icone = ICONES[meio];
  const trechos = l.trechos.filter((t) => t.tipo === meio);
  return (
    <section aria-labelledby={`meio-${meio}`}>
      <h2 id={`meio-${meio}`} className="mb-3 flex items-center gap-2 text-xl font-bold">
        <Icone aria-hidden className="size-6" /> {nomeDoMeio(meio)}
      </h2>
      {trechos.length ? (
        <ul className="mb-3 flex flex-col gap-3">
          {trechos.map((t) => (
            <li key={t.id} className="flex items-start gap-3 rounded-3xl border border-borda bg-white p-4">
              <div className="min-w-0 flex-1">
                {t.descricao ? <p className="font-bold">{t.descricao}</p> : null}
                <p>
                  <span className="font-semibold">Saída:</span> {diaEHora(t.saidaData, t.saidaHora)}
                </p>
                {t.chegadaData ? (
                  <p className="text-texto-2">
                    <span className="font-semibold">Chegada prevista:</span> {diaEHora(t.chegadaData, t.chegadaHora)}
                  </p>
                ) : null}
                {t.link ? (
                  <a href={t.link} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-2 font-semibold text-link hover:underline">
                    <ExternalLink aria-hidden className="size-5" /> Comprar a passagem
                  </a>
                ) : null}
              </div>
              {l.podeEditar ? (
                <Link
                  to="/viagens/$id/trecho"
                  params={{ id: viagemId }}
                  search={{ tipo: meio, trechoId: t.id }}
                  aria-label={`Editar ${t.descricao ?? nomeDoMeio(meio)}`}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-borda-forte hover:border-grafite"
                >
                  <Pencil aria-hidden className="size-5" />
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 text-texto-3">{l.podeEditar ? "Falta o dia e o horário da saída." : "Quem organiza ainda vai pôr os horários."}</p>
      )}
      {l.podeEditar ? (
        <Button asChild variant="contorno" tamanho="pequeno">
          <Link to="/viagens/$id/trecho" params={{ id: viagemId }} search={{ tipo: meio }}>
            <Plus aria-hidden /> Adicionar {meio === "aviao" ? "voo" : "horário"}
          </Link>
        </Button>
      ) : null}
    </section>
  );
}
