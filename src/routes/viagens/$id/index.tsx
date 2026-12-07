import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BedDouble, Bell, Bus, CalendarDays, Car, ChevronRight, ClipboardList, House, MapPin, Pencil, Route as IconeRoteiro, ShoppingCart, Sparkles, UserPlus } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Carregando, Confirmar, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { AbasViagem } from "@/features/viagens/abas";
import { Voltar } from "@/features/viagens/voltar";
import { EsperandoPasse } from "@/features/viagens/planos";
import { mensagemErro } from "@/lib/api";
import type { Viagem } from "@/lib/tipos";
import { useNotificacoes, useRemoverMembro, useViagem } from "@/lib/consultas";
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
    : organizo
      ? "Quem entrou primeiro depois de você passa a organizar."
      : "Para voltar, você vai precisar de um convite novo.";

  return (
    <Pagina>
      <Voltar to="/viagens" rotulo="Suas viagens" />
      <AbasViagem id={id} atual="viagem" />

      <section className="mb-8 flex flex-col gap-3 rounded-3xl bg-coral p-6 text-tinta-coral sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <Selo tom="areia">{contagem(v.dataIda, v.dataVolta)}</Selo>
          <div className="flex gap-2">
            <Sino viagemId={id} />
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
              {v.plano.origem === "gratuito" ? `Até ${v.plano.membros} pessoas. Com um Passe, a galera libera mais.` : `Até ${v.plano.membros} pessoas e o resto liberado.`}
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
        <Link to="/viagens/$id/info" params={{ id }} className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-4 hover:border-borda-forte">
          <House aria-hidden className="size-6" />
          <span className="font-bold">Informações</span>
          <span className="text-sm text-texto-3">Endereço, check-in, Wi-Fi e regras</span>
        </Link>
        <Link to="/viagens/$id/roteiro" params={{ id }} className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-4 hover:border-borda-forte">
          <IconeRoteiro aria-hidden className="size-6" />
          <span className="font-bold">Roteiro</span>
          <span className="text-sm text-texto-3">O que rola em cada dia</span>
        </Link>
        {v.pendencias ? (
          <>
            <Link to="/viagens/$id/acomodacao" params={{ id }} className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-4 hover:border-borda-forte">
              <BedDouble aria-hidden className="size-6" />
              <span className="font-bold">Acomodação</span>
              <span className="text-sm text-texto-3">{v.pendencias.acomodacao ? "Ainda a definir" : "Onde a galera fica, reservas e aluguel"}</span>
            </Link>
            <Link to="/viagens/$id/locomocao" params={{ id }} className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-4 hover:border-borda-forte">
              <Bus aria-hidden className="size-6" />
              <span className="font-bold">Locomoção</span>
              <span className="text-sm text-texto-3">{v.pendencias.locomocao ? "Ainda a definir" : v.locomocao?.modo === "cada_um" ? "Cada um por si" : "Saídas, chegadas e passagens"}</span>
            </Link>
          </>
        ) : null}
        {/* Os Carros aparecem com o carro na locomoção, ou enquanto ela não foi definida (2.1). */}
        {v.carros !== false ? (
          <Link to="/viagens/$id/carros" params={{ id }} className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-4 hover:border-borda-forte">
            <Car aria-hidden className="size-6" />
            <span className="font-bold">Carros</span>
            <span className="text-sm text-texto-3">Quem vai em qual carro e as passagens</span>
          </Link>
        ) : null}
        <Link to="/viagens/$id/compras" params={{ id }} className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-4 hover:border-borda-forte">
          <ShoppingCart aria-hidden className="size-6" />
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
              <Avatar nome={m.nome} />
              <div className="min-w-0 flex-1">
                <p className={m.bloqueado ? "truncate font-semibold text-texto-3" : "truncate font-semibold"}>
                  {m.nome}
                  {m.voce ? <span className="font-normal text-texto-3"> (você)</span> : null}
                </p>
                {m.papel === "organizador" ? <p className="text-sm text-texto-3">Organiza a viagem</p> : null}
              </div>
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

/** Sino com quantas notificações da viagem faltam ler. */
function Sino({ viagemId }: { viagemId: string }) {
  const n = useNotificacoes(viagemId).data?.naoLidas ?? 0;
  return (
    <Link
      to="/viagens/$id/notificacoes"
      params={{ id: viagemId }}
      aria-label={n ? `Notificações: ${n} não lidas` : "Notificações"}
      className="relative inline-flex size-11 items-center justify-center rounded-full bg-areia text-grafite hover:bg-white"
    >
      <Bell aria-hidden className="size-5" />
      {n ? (
        <span aria-hidden className="absolute -top-1 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-coral bg-grafite px-1 text-[11px] font-bold text-areia">
          {n > 9 ? "9+" : n}
        </span>
      ) : null}
    </Link>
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
