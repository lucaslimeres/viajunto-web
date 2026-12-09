import { createFileRoute, Link } from "@tanstack/react-router";
import { Car, Check, MapPin, Pencil, Ticket } from "lucide-react";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Carregando, Confirmar, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useEntrarNoCarro, useLogistica, useSairDoCarro, useFotosDaGalera } from "@/lib/consultas";
import type { Carro, Logistica } from "@/lib/tipos";

/** Quem vai em qual carro, quem ainda não tem carro e quem vai de ônibus, avião ou por conta. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/carros")({
  component: () => (
    <AreaLogada>
      <TelaCarros />
    </AreaLogada>
  ),
});

function TelaCarros() {
  const { id } = Route.useParams();
  const fotoDe = useFotosDaGalera(id);
  const logistica = useLogistica(id);
  const l = logistica.data;
  return (
    <Pagina>
      <Voltar to="/viagens/$id" params={{ id }} rotulo="Viagem" />
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-4xl leading-tight">Carros</h1>
        <Button asChild>
          <Link to="/viagens/$id/carro" params={{ id }}>
            <Car aria-hidden />
            Oferecer um carro
          </Link>
        </Button>
      </div>
      {logistica.isError ? (
        <Aviso>{mensagemErro(logistica.error)}</Aviso>
      ) : !l ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-6">
          <ComoEuVou viagemId={id} logistica={l} />
          {l.carros.length ? (
            <ul className="flex flex-col gap-4">
              {l.carros.map((c) => (
                <li key={c.id}>
                  <CartaoCarro viagemId={id} carro={c} meuCarro={l.eu.carroId} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-3xl border border-borda bg-white p-8 text-center">
              <Car aria-hidden className="size-7 text-texto-3" />
              <p className="font-bold">Nenhum carro ainda</p>
              <p className="text-sm text-texto-3">Vai de carro? Ofereça as vagas e a galera escolhe onde vai.</p>
            </div>
          )}

          {l.semCarro.length ? (
            <section>
              <h2 className="mb-3 text-xl font-bold">Ainda sem carro ({l.semCarro.length})</h2>
              <ul className="flex flex-wrap gap-2">
                {l.semCarro.map((p) => (
                  <li key={p.id} className="inline-flex items-center gap-2 rounded-full border border-borda bg-white py-1 pr-3 pl-1 font-semibold">
                    <Avatar nome={p.nome} tamanho={28} foto={fotoDe(p.id)} />
                    {p.voce ? "Você" : p.nome}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {l.outros.length ? (
            <section>
              <h2 className="mb-3 text-xl font-bold">Vão de outro jeito</h2>
              <ul className="flex flex-col gap-2">
                {l.outros.map((o) => (
                  <li key={o.pessoa.id} className="flex items-center gap-3 rounded-2xl border border-borda bg-white p-3">
                    <Avatar nome={o.pessoa.nome} foto={fotoDe(o.pessoa.id)} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{o.pessoa.voce ? "Você" : o.pessoa.nome}</p>
                      <p className="text-sm text-texto-3">
                        {o.modo === "passagem" ? "Ônibus ou avião" : "Por conta"}
                        {o.detalhe ? ` · ${o.detalhe}` : ""}
                      </p>
                    </div>
                    {o.modo === "passagem" ? o.comprada ? <Selo tom="piscina">Passagem comprada</Selo> : <Selo tom="coral">Falta comprar</Selo> : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </Pagina>
  );
}

function ComoEuVou({ viagemId, logistica: l }: { viagemId: string; logistica: Logistica }) {
  const carro = l.carros.find((c) => c.id === l.eu.carroId);
  const texto =
    l.eu.modo === "carro" && carro
      ? l.eu.motorista
        ? `Você dirige o ${carro.nome}.`
        : `Você vai no ${carro.nome}.`
      : l.eu.modo === "passagem"
        ? l.eu.comprada
          ? "Você vai de ônibus ou avião. Passagem comprada!"
          : "Você vai de ônibus ou avião. Falta comprar a passagem."
        : l.eu.modo === "por_conta"
          ? "Você vai por conta."
          : "Escolha um carro com vaga ou diga como vai.";
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-grafite p-5 text-areia sm:flex-row sm:items-center">
      <div className="flex-1">
        <h2 className="font-bold">Como você vai</h2>
        <p className="text-sm">{texto}</p>
        {l.eu.detalhe && l.eu.modo !== "carro" ? <p className="text-sm opacity-90">{l.eu.detalhe}</p> : null}
      </div>
      <Link
        to="/viagens/$id/transporte"
        params={{ id: viagemId }}
        aria-label="Vou de ônibus, avião ou por conta"
        className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-areia px-4 text-[15px] font-semibold text-grafite hover:bg-white sm:self-center"
      >
        <Ticket aria-hidden className="size-[18px]" />
        Outro jeito
      </Link>
    </section>
  );
}

function CartaoCarro({ viagemId, carro: c, meuCarro }: { viagemId: string; carro: Carro; meuCarro: string | null }) {
  const fotoDe = useFotosDaGalera(viagemId);
  const entrar = useEntrarNoCarro(viagemId);
  const sair = useSairDoCarro(viagemId);
  const [trocando, setTrocando] = useState(false);
  const eu = c.ocupantes.find((o) => o.voce);
  const erro = entrar.error ?? sair.error;
  const ir = (motorista = false) => entrar.mutate({ carroId: c.id, ...(motorista ? { motorista } : {}) }, { onSettled: () => setTrocando(false) });

  return (
    <article className="flex flex-col gap-3 rounded-3xl border border-borda bg-white p-5">
      <div className="flex items-center gap-3">
        <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lavanda">
          <Car className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="min-w-0 [overflow-wrap:anywhere] text-lg font-bold">{c.nome}</h3>
          <p className="text-sm text-texto-3">
            {c.ocupantes.length} de {c.lugares} lugares{c.alugado ? (c.reservado ? " · alugado, reservado" : " · alugado, falta reservar") : ""}
          </p>
        </div>
        {c.podeEditar ? (
          <Link
            to="/viagens/$id/carro"
            params={{ id: viagemId }}
            search={{ carroId: c.id }}
            aria-label={`Editar ${c.nome}`}
            className="inline-flex size-11 items-center justify-center rounded-full hover:bg-areia"
          >
            <Pencil aria-hidden className="size-5" />
          </Link>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {c.vagas ? <Selo tom="piscina">{c.vagas === 1 ? "1 vaga" : `${c.vagas} vagas`}</Selo> : <Selo tom="areia">Lotado</Selo>}
        {!c.motorista ? <Selo tom="coral">Falta quem dirija</Selo> : null}
      </div>
      {c.saida ? (
        <p className="flex items-center gap-2 text-sm text-texto-2">
          <MapPin aria-hidden className="size-4 shrink-0" />
          Sai de {c.saida}
        </p>
      ) : null}
      {c.ocupantes.length ? (
        <ul className="flex flex-col gap-2" aria-label={`Quem vai no ${c.nome}`}>
          {c.ocupantes.map((o) => (
            <li key={o.id} className="flex items-center gap-2">
              <Avatar nome={o.nome} tamanho={32} foto={fotoDe(o.id)} />
              <span className="flex-1 min-w-0 [overflow-wrap:anywhere] font-semibold">{o.voce ? "Você" : o.nome}</span>
              {c.motorista?.id === o.id ? <span className="text-sm text-texto-3">Dirige</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {eu ? (
          <>
            <span className="flex flex-1 items-center gap-2 text-sm font-semibold text-tinta-piscina">
              <Check aria-hidden className="size-[18px]" />
              Você vai nesse
            </span>
            {!c.motorista ? (
              <Button variant="contorno" tamanho="pequeno" disabled={entrar.isPending} onClick={() => ir(true)}>
                Eu dirijo
              </Button>
            ) : null}
            <Button variant="texto" disabled={sair.isPending} onClick={() => sair.mutate({ carroId: c.id, usuarioId: eu.id })}>
              Sair do carro
            </Button>
          </>
        ) : c.vagas ? (
          meuCarro && meuCarro !== c.id ? (
            <Confirmar
              titulo={`Trocar para o ${c.nome}?`}
              texto="Você sai do carro em que está agora."
              confirmar="Trocar"
              aoConfirmar={() => {
                setTrocando(true);
                ir();
              }}
              gatilho={
                <Button variant="grafite" tamanho="pequeno" disabled={trocando}>
                  Quero ir nesse
                </Button>
              }
            />
          ) : (
            <Button variant="grafite" tamanho="pequeno" disabled={entrar.isPending} onClick={() => ir()}>
              Quero ir nesse
            </Button>
          )
        ) : null}
      </div>
      <Aviso>{erro ? mensagemErro(erro) : null}</Aviso>
    </article>
  );
}
