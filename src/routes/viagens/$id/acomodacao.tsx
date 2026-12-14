import { createFileRoute, Link } from "@tanstack/react-router";
import { BedDouble, Check, ExternalLink, ImagePlus, MapPin, Pencil, Plus } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Marcar } from "@/features/viagens/escolha";
import { InfoDaHospedagem } from "@/features/viagens/hospedagem";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { cabemFotos, nomeDoTipo, textoFotoAcomodacao } from "@/lib/configuracao";
import { useAcomodacoes, useMarcarParcela, useMarcarReserva, useSemAcomodacao } from "@/lib/consultas";
import { reais } from "@/lib/dinheiro";
import type { Acomodacao } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** Onde a galera fica (2.1): o lugar, quem já reservou e quem já pagou a casa. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/acomodacao")({
  component: () => (
    <AreaLogada>
      <TelaAcomodacao />
    </AreaLogada>
  ),
});

function TelaAcomodacao() {
  const { id } = Route.useParams();
  const consulta = useAcomodacoes(id);
  const sem = useSemAcomodacao(id);
  const a = consulta.data;
  return (
    <Pagina>
      <Voltar to="/viagens/$id" params={{ id }} rotulo="Viagem" />
      <h1 className="font-display mb-3 text-4xl leading-tight">Acomodação</h1>
      {consulta.isError ? (
        <Aviso>{mensagemErro(consulta.error)}</Aviso>
      ) : !a ? (
        <Carregando />
      ) : (
        <>
          <p className="mb-8 text-texto-2">
            {a.acomodacoes.length ? "Onde a galera fica. Marque aqui o que você já resolveu." : a.semAcomodacao ? "Ninguém precisa de hospedagem nessa viagem." : "Ainda a definir. Hotel, pousada, casa alugada ou a casa de alguém?"}
          </p>
          <div className="flex flex-col gap-6">
            {a.acomodacoes.map((x) => (
              <CartaoAcomodacao key={x.id} viagemId={id} a={x} podeEditar={a.podeEditar} />
            ))}
          </div>
          {a.podeEditar ? (
            <div className="mt-8 flex flex-col gap-4">
              <Button asChild tamanho="grande">
                <Link to="/viagens/$id/acomodacao-editar" params={{ id }} search={{}}>
                  <Plus aria-hidden /> {a.acomodacoes.length ? "Adicionar outra acomodação" : "Adicionar acomodação"}
                </Link>
              </Button>
              {!a.acomodacoes.length ? <Marcar rotulo="Ninguém precisa de hospedagem" ajuda="Bate e volta, ou cada um se vira." valor={a.semAcomodacao} aoMudar={(v) => sem.mutate(v)} /> : null}
              <Aviso>{sem.isError ? mensagemErro(sem.error) : null}</Aviso>
            </div>
          ) : !a.acomodacoes.length ? (
            <p className="text-texto-3">Quem organiza vai preencher aqui.</p>
          ) : null}
        </>
      )}
    </Pagina>
  );
}

function CartaoAcomodacao({ viagemId, a, podeEditar }: { viagemId: string; a: Acomodacao; podeEditar: boolean }) {
  return (
    <article className="flex flex-col gap-4 rounded-3xl border border-borda bg-white p-5">
      <div className="flex items-start gap-3">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-piscina-claro text-tinta-piscina">
          <BedDouble aria-hidden className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <Selo tom="areia">{nomeDoTipo(a.tipo)}</Selo>
          <h2 className="mt-1 text-xl font-bold">{a.nome}</h2>
        </div>
        {podeEditar ? (
          <Link
            to="/viagens/$id/acomodacao-editar"
            params={{ id: viagemId }}
            search={{ acomodacaoId: a.id }}
            aria-label={`Editar ${a.nome}`}
            className="inline-flex size-11 items-center justify-center rounded-full border border-borda-forte hover:border-grafite"
          >
            <Pencil aria-hidden className="size-5" />
          </Link>
        ) : null}
      </div>
      <a href={a.mapa} target="_blank" rel="noreferrer" className="flex min-h-11 items-start gap-2 text-link hover:underline">
        <MapPin aria-hidden className="mt-0.5 size-5 shrink-0" />
        <span>
          {a.endereco}
          {a.complemento ? <span className="block text-texto-3">{a.complemento}</span> : null}
        </span>
      </a>
      {a.link ? (
        <a href={a.link} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold text-link hover:underline">
          <ExternalLink aria-hidden className="size-5" /> Ver o lugar ou a reserva
        </a>
      ) : null}
      <FotosDaAcomodacao viagemId={viagemId} a={a} podeEditar={podeEditar} />
      <InfoDaHospedagem i={a} />
      {a.reservas ? <Reservas viagemId={viagemId} a={a} /> : null}
      {a.aluguel ? <Aluguel viagemId={viagemId} a={a} podeEditar={podeEditar} /> : null}
    </article>
  );
}

/** As fotos do lugar (decisão 40), numa fileira que rola para o lado. Quem organiza põe mais. */
function FotosDaAcomodacao({ viagemId, a, podeEditar }: { viagemId: string; a: Acomodacao; podeEditar: boolean }) {
  const fotos = a.fotos ?? [];
  if (!fotos.length && !podeEditar) return null;
  return (
    <div className="flex flex-col gap-3">
      {fotos.length ? (
        <ul aria-label={`Fotos de ${a.nome}`} className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
          {fotos.map((f, i) => (
            <li key={f.id} className="w-40 shrink-0 snap-start">
              <Link
                to="/viagens/$id/acomodacao-foto"
                params={{ id: viagemId }}
                search={{ acomodacaoId: a.id, fotoId: f.id }}
                aria-label={`Abrir ${textoFotoAcomodacao(f.titulo, i)}`}
                className="flex flex-col gap-1 rounded-2xl hover:opacity-90"
              >
                <img src={f.url} alt="" loading="lazy" className="aspect-[4/3] w-40 rounded-2xl bg-borda object-cover" />
                {f.titulo ? <span className="text-sm font-semibold">{f.titulo}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {podeEditar && cabemFotos(fotos.length) > 0 ? (
        <Button asChild variant="contorno" className="self-start">
          <Link to="/viagens/$id/acomodacao-fotos" params={{ id: viagemId }} search={{ acomodacaoId: a.id }}>
            <ImagePlus aria-hidden /> {fotos.length ? "Pôr mais fotos" : "Pôr fotos do lugar"}
          </Link>
        </Button>
      ) : null}
    </div>
  );
}

function Reservas({ viagemId, a }: { viagemId: string; a: Acomodacao }) {
  const marcar = useMarcarReserva(viagemId);
  const lista = a.reservas!;
  const eu = lista.find((r) => r.voce);
  const feitas = lista.filter((r) => r.reservou).length;
  return (
    <section aria-label="Reservas" className="flex flex-col gap-3 border-t border-borda pt-4">
      <h3 className="font-bold">
        Reservas: {feitas} de {lista.length}
      </h3>
      {eu ? <Marcar rotulo="Já fiz a minha reserva" valor={eu.reservou} aoMudar={(reservou) => marcar.mutate({ acomodacaoId: a.id, reservou })} /> : null}
      <ul className="flex flex-wrap gap-2">
        {lista.map((r) => (
          <li key={r.usuarioId} className={cn("inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-sm font-semibold", r.reservou ? "bg-piscina-claro text-tinta-piscina" : "bg-areia text-texto-3")}>
            {r.reservou ? <Check aria-hidden className="size-4" /> : null}
            {r.nome}
            {r.voce ? " (você)" : ""}
            <span className="sr-only">{r.reservou ? ": reservou" : ": ainda não reservou"}</span>
          </li>
        ))}
      </ul>
      <Aviso>{marcar.isError ? mensagemErro(marcar.error) : null}</Aviso>
    </section>
  );
}

function Aluguel({ viagemId, a, podeEditar }: { viagemId: string; a: Acomodacao; podeEditar: boolean }) {
  const marcar = useMarcarParcela(viagemId);
  const al = a.aluguel!;
  if (!al.valor)
    return <p className="border-t border-borda pt-4 text-texto-3">{podeEditar ? "Preencha o valor do aluguel para dividir entre a galera." : "Quem organiza ainda vai preencher o valor do aluguel."}</p>;
  const quitados = al.pessoas.filter((p) => p.quitado).length;
  // Quem organiza marca a de todo mundo; o resto marca a própria, e vê a dos outros.
  const ordem = [...al.pessoas].sort((x, y) => Number(y.voce) - Number(x.voce));
  return (
    <section aria-label="Aluguel" className="flex flex-col gap-4 border-t border-borda pt-4">
      <div>
        <h3 className="font-bold">
          Aluguel de {reais(al.valor)} {al.parcelas > 1 ? `em ${al.parcelas} parcelas` : "à vista"}
        </h3>
        <p className="text-sm text-texto-3">
          Dividido entre {al.pessoas.length} {al.pessoas.length === 1 ? "pessoa" : "pessoas"}. {quitados} de {al.pessoas.length} já {quitados === 1 ? "pagou" : "pagaram"} tudo.
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {ordem.map((p) => {
          const pode = p.voce || podeEditar;
          return (
            <li key={p.usuarioId} className={cn("rounded-2xl p-4", p.voce ? "bg-piscina-claro text-tinta-piscina" : "bg-areia")}>
              <p className="mb-2 flex items-center justify-between gap-2 font-semibold">
                <span>
                  {p.nome}
                  {p.voce ? " (você)" : ""}
                </span>
                <span>{reais(p.cota)}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {p.parcelas.map((parc) => {
                  const rotulo = al.parcelas > 1 ? `${parc.numero}ª · ${reais(parc.valor)}` : "Paguei a minha parte";
                  const texto = p.voce || al.parcelas > 1 ? rotulo : "Pagou";
                  return pode ? (
                    <button
                      key={parc.numero}
                      type="button"
                      aria-pressed={parc.paga}
                      aria-label={`${p.voce ? "Minha" : p.nome}: ${al.parcelas > 1 ? `parcela ${parc.numero}` : "parte"} ${parc.paga ? "paga" : "não paga"}`}
                      disabled={marcar.isPending}
                      onClick={() => marcar.mutate({ acomodacaoId: a.id, usuarioId: p.usuarioId, parcela: parc.numero, paga: !parc.paga })}
                      className={cn(
                        "inline-flex min-h-11 items-center gap-1 rounded-full border px-4 text-sm font-semibold",
                        parc.paga ? "border-grafite bg-noite text-areia" : "border-borda-forte bg-white text-grafite hover:border-grafite",
                      )}
                    >
                      {parc.paga ? <Check aria-hidden className="size-4" /> : null}
                      {texto}
                    </button>
                  ) : (
                    <span key={parc.numero} className={cn("inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-sm font-semibold", parc.paga ? "bg-noite text-areia" : "bg-white text-texto-3")}>
                      {parc.paga ? <Check aria-hidden className="size-4" /> : null}
                      {al.parcelas > 1 ? `${parc.numero}ª` : parc.paga ? "Pagou" : "Falta pagar"}
                    </span>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
      <Aviso>{marcar.isError ? mensagemErro(marcar.error) : null}</Aviso>
    </section>
  );
}
