import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BedDouble, PiggyBank, Wallet, Bus, CalendarDays, ChevronRight, ClipboardList, MapPin, Pencil, Route as IconeRoteiro, ShoppingCart, Sparkles, UserPlus, UserRoundPlus } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Rastro } from "@/components/rastro";
import { Aviso, Avatar, Carregando, Confirmar, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { AbasViagem } from "@/features/viagens/abas";
import { Voltar } from "@/features/viagens/voltar";
import { EsperandoPasse } from "@/features/viagens/planos";
import { mensagemErro } from "@/lib/api";
import type { Viagem } from "@/lib/tipos";
import { useContas, useRemoverMembro, useViagem } from "@/lib/consultas";
import { reais, reaisCurto } from "@/lib/dinheiro";
import { textoPessoas } from "@/lib/planos";
import { contagem, periodo } from "@/lib/datas";
import { emLista, faltando } from "@/lib/configuracao";

export const Route = createFileRoute("/viagens/$id/")({
  component: () => (
    <AreaLogada>
      <TelaViagem />
    </AreaLogada>
  ),
});

function TelaViagem() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const viagem = useViagem(id);
  const remover = useRemoverMembro(id);

  if (viagem.isError)
    return (
      <Pagina>
        <Voltar to="/viagens" rotulo="Suas viagens" />
        <Aviso>{mensagemErro(viagem.error)}</Aviso>
      </Pagina>
    );
  if (!viagem.data) return <Carregando />;

  const v = viagem.data;
  const organizo = v.papel === "organizador";
  const eu = v.membros.find((m) => m.voce);
  const sozinho = v.membros.length === 1;
  const avisoSair = sozinho
    ? "Você é a única pessoa da viagem. Saindo, ela é apagada."
    : v.principal
      ? "Quem organiza com você há mais tempo (ou, sem ninguém, quem entrou primeiro) passa a cuidar da viagem."
      : "Para voltar, você vai precisar de um convite novo.";

  return (
    <Pagina>
      <Voltar to="/viagens" rotulo="Suas viagens" />
      <AbasViagem id={id} atual="viagem" />

      <section className="relative mb-8 flex flex-col gap-3 overflow-hidden rounded-[28px] bg-coral p-6 text-tinta-coral sm:p-8">
        {/* O rastro até o destino, como no manual da identidade 2.2. */}
        <Rastro className="absolute right-8 bottom-6 w-28 text-tinta-coral/55 sm:w-40" />
        <div className="flex items-start justify-between gap-4">
          <Selo tom="areia">{contagem(v.dataIda, v.dataVolta)}</Selo>
          <div className="flex gap-2">
            {organizo ? (
              <Link
                to="/viagens/$id/editar"
                params={{ id }}
                aria-label="Editar viagem"
                className="inline-flex size-11 items-center justify-center rounded-full bg-areia text-grafite hover:bg-white"
              >
                <Pencil aria-hidden className="size-5" />
              </Link>
            ) : null}
          </div>
        </div>
        <h1 className="font-display text-4xl leading-tight sm:text-5xl">{v.nome}</h1>
        <p className="flex items-center gap-2 font-semibold">
          <MapPin aria-hidden className="size-5 shrink-0" /> {v.destinos?.length ? v.destinos.map((d) => d.nome).join(" · ") : v.destino}
        </p>
        <p className="flex items-center gap-2 font-semibold">
          <CalendarDays aria-hidden className="size-5" /> {periodo(v.dataIda, v.dataVolta)}
        </p>
      </section>

      <Totais id={id} />

      {v.plano ? (
        <Link
          to="/viagens/$id/plano"
          params={{ id }}
          aria-label={`Plano da viagem: ${v.plano.nome}`}
          className={`mb-6 flex min-h-11 items-center gap-3 rounded-3xl border p-4 ${v.plano.origem === "gratuito" ? "border-borda bg-white hover:border-borda-forte" : "border-piscina bg-piscina-claro text-tinta-piscina"}`}
        >
          <Sparkles aria-hidden className="size-5 shrink-0" />
          <span className="flex-1">
            <span className="block font-bold">{v.plano.nome}</span>
            <span className={v.plano.origem === "gratuito" ? "block text-sm text-texto-3" : "block text-sm"}>
              {v.plano.origem === "gratuito" ? `${textoPessoas(v.plano)}. Com um Passe, a galera libera mais.` : `${textoPessoas(v.plano)} e o resto liberado.`}
            </span>
          </span>
          <ChevronRight aria-hidden className="size-5" />
        </Link>
      ) : null}

      {v.esperandoPasse ? (
        <Link to="/viagens/$id/plano" params={{ id }} className="mb-6 block hover:opacity-90">
          <EsperandoPasse />
        </Link>
      ) : null}

      <Configurar id={id} faltam={faltando(v.pendencias)} pendencias={v.pendencias} organizo={organizo} />

      <nav aria-label="Da viagem" className="mb-8 grid grid-cols-2 gap-3">
        <Link to="/viagens/$id/roteiro" params={{ id }} className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-4 hover:border-borda-forte">
          <IconeRoteiro aria-hidden className="size-6 text-coral" />
          <span className="font-bold">Roteiro</span>
          <span className="text-sm text-texto-3">O que rola em cada dia</span>
        </Link>
        {v.pendencias ? (
          <>
            <Link to="/viagens/$id/acomodacao" params={{ id }} className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-4 hover:border-borda-forte">
              <BedDouble aria-hidden className="size-6 text-coral" />
              <span className="font-bold">Acomodação</span>
              <span className="text-sm text-texto-3">{v.pendencias.acomodacao ? "Ainda a definir" : "Onde fica, check-in, Wi-Fi e regras"}</span>
            </Link>
            <Link to="/viagens/$id/locomocao" params={{ id }} className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-4 hover:border-borda-forte">
              <Bus aria-hidden className="size-6 text-coral" />
              <span className="font-bold">Locomoção</span>
              <span className="text-sm text-texto-3">{v.pendencias.locomocao ? "Ainda a definir" : v.locomocao?.modo === "cada_um" ? "Cada um por si" : v.locomocao?.meios.includes("carro") ? "Passagens e carros" : "Saídas, chegadas e passagens"}</span>
            </Link>
          </>
        ) : null}
        <Link to="/viagens/$id/compras" params={{ id }} className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-4 hover:border-borda-forte">
          <ShoppingCart aria-hidden className="size-6 text-coral" />
          <span className="font-bold">Compras</span>
          <span className="text-sm text-texto-3">A lista do grupo e quem compra o quê</span>
        </Link>
      </nav>

      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-bold">Quem vai ({v.membros.length})</h2>
        {v.esperandoPasse ? null : (
          <Button asChild>
            <Link to="/viagens/$id/convidar" params={{ id }}>
              <UserPlus aria-hidden /> Convidar a galera
            </Link>
          </Button>
        )}
      </div>

      {remover.isError ? <Aviso>{mensagemErro(remover.error)}</Aviso> : null}

      <ul className="mb-4 flex flex-col gap-3">
        {v.membros.map((m) => {
          const linha = (
            <>
              <Avatar nome={m.nome} foto={m.foto} />
              <div className="min-w-0 flex-1">
                <p className={m.bloqueado ? "font-semibold text-texto-3 [overflow-wrap:anywhere]" : "font-semibold [overflow-wrap:anywhere]"}>
                  {m.nome}
                  {m.voce ? <span className="font-normal text-texto-3"> (você)</span> : null}
                </p>
                {m.papel === "organizador" ? <p className="text-sm text-texto-3">{m.principal ? "Criou e organiza a viagem" : "Organiza a viagem"}</p> : null}
              </div>
              {m.fantasma ? <Selo tom="neutro">Sem conta</Selo> : null}
            </>
          );
          const caixa = "flex items-center gap-3 rounded-2xl border border-borda bg-white px-4 py-3";
          // Clicar em alguém abre denunciar, bloquear e (para quem organiza) tirar da viagem.
          return (
            <li key={m.id}>
              {m.voce ? (
                <div className={caixa}>{linha}</div>
              ) : (
                <Link
                  to="/viagens/$id/pessoa/$usuarioId"
                  params={{ id, usuarioId: m.id }}
                  aria-label={`${m.nome}: opções`}
                  className={`${caixa} hover:border-borda-forte`}
                >
                  {linha}
                  <ChevronRight aria-hidden className="size-5 text-texto-3" />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      {sozinho ? <p className="mb-4 text-texto-3">Ainda é só você. Manda o convite no grupo do WhatsApp!</p> : null}
      {organizo ? (
        <Button asChild variant="contorno">
          <Link to="/viagens/$id/fantasma" params={{ id }}>
            <UserRoundPlus aria-hidden /> Pôr quem não tem conta
          </Link>
        </Button>
      ) : null}

      {eu ? (
        <div className="mt-8 flex flex-wrap justify-center gap-x-4">
          <Confirmar
            titulo="Sair da viagem?"
            texto={avisoSair}
            confirmar="Sair"
            aoConfirmar={() => remover.mutate(eu.id, { onSuccess: () => void navigate({ to: "/viagens", replace: true }) })}
            gatilho={
              <Button variant="texto" disabled={remover.isPending}>
                Sair da viagem
              </Button>
            }
          />
          {!organizo ? (
            <Button asChild variant="texto">
              <Link to="/denunciar" search={{ alvo: "viagem", viagemId: v.id, nome: v.nome }}>
                Denunciar viagem
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </Pagina>
  );
}

/** O que falta configurar na viagem (2.1). Quem organiza preenche; o resto da galera só vê. */
function Configurar({ id, faltam, pendencias, organizo }: { id: string; faltam: string[]; pendencias: Viagem["pendencias"]; organizo: boolean }) {
  if (!pendencias || !faltam.length) return null;
  const itens = [
    pendencias.destinos ? { rotulo: "Destinos", to: "/viagens/$id/editar" as const } : null,
    pendencias.acomodacao ? { rotulo: "Acomodação", to: "/viagens/$id/acomodacao" as const } : null,
    pendencias.locomocao ? { rotulo: "Locomoção", to: "/viagens/$id/locomocao" as const } : null,
  ].filter((x) => !!x);
  return (
    <section aria-labelledby="configurar" className="mb-6 rounded-3xl bg-sol-claro p-5 text-grafite">
      <h2 id="configurar" className="flex items-center gap-2 text-lg font-bold">
        <ClipboardList aria-hidden className="size-5" /> {organizo ? "Configure a viagem" : "A viagem ainda está sendo planejada"}
      </h2>
      <p className="mt-1 mb-4 text-texto-2">
        Falta definir {emLista(faltam)}. {organizo ? "Dá para ir preenchendo enquanto a galera decide." : "Quem organiza vai preenchendo."}
      </p>
      <div className="flex flex-wrap gap-2">
        {itens.map((i) =>
          organizo || i.to !== "/viagens/$id/editar" ? (
            <Link key={i.rotulo} to={i.to} params={{ id }} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-grafite bg-white px-4 font-semibold hover:bg-areia">
              {i.rotulo} <ChevronRight aria-hidden className="size-4" />
            </Link>
          ) : (
            <span key={i.rotulo} className="inline-flex min-h-11 items-center rounded-full border border-borda-forte bg-white px-4 font-semibold text-texto-3">
              {i.rotulo}
            </span>
          ),
        )}
      </div>
    </section>
  );
}

/** O total gasto e o que tem no cofrinho, com o atalho para as Contas. Os números vêm da API. */
function Totais({ id }: { id: string }) {
  const contas = useContas(id);
  if (!contas.data) return null;
  const c = contas.data;
  return (
    <Link
      to="/viagens/$id/contas"
      params={{ id }}
      aria-label={`Gastos: ${reais(c.total)} no total${c.cofrinho ? `, ${reais(c.cofrinho.disponivel)} no cofrinho` : ""}`}
      className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-piscina bg-piscina/30 text-tinta-piscina hover:opacity-90"
    >
      <span className="flex min-w-0 flex-col gap-1 bg-piscina-claro p-4 sm:p-5">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Wallet aria-hidden className="size-4 shrink-0" /> Total gasto
        </span>
        <span className="font-display text-2xl leading-tight sm:text-3xl">{reaisCurto(c.total)}</span>
        <span className="text-sm">{c.pessoas > 1 ? `${reais(c.porPessoa)} por pessoa` : "Só você por enquanto"}</span>
      </span>
      <span className="flex min-w-0 flex-col gap-1 bg-piscina-claro p-4 sm:p-5">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <PiggyBank aria-hidden className="size-4 shrink-0" /> No cofrinho
        </span>
        <span className="font-display text-2xl leading-tight sm:text-3xl">{reaisCurto(c.cofrinho?.disponivel ?? 0)}</span>
        <span className="text-sm">{c.cofrinho ? `A galera deu ${reais(c.cofrinho.dado)}` : "Ainda vazio"}</span>
      </span>
    </Link>
  );
}
