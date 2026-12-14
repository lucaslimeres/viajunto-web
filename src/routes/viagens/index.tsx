import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, Plus, Ticket, Users } from "lucide-react";
import type { ReactNode } from "react";
import { Pagina } from "@/components/layout";
import { Simbolo } from "@/components/logo";
import { Aviso, Carregando, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { mensagemErro } from "@/lib/api";
import { useViagens } from "@/lib/consultas";
import { contagem, periodo } from "@/lib/datas";
import { seloDoPlano } from "@/lib/planos";
import type { ViagemResumo } from "@/lib/tipos";

export const Route = createFileRoute("/viagens/")({
  component: () => (
    <AreaLogada>
      <MinhasViagens />
    </AreaLogada>
  ),
});

function MinhasViagens() {
  const viagens = useViagens();
  const lista = viagens.data ?? [];
  const vazio = viagens.isSuccess && lista.length === 0;

  const acoes = (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <Button asChild tamanho="grande" className="whitespace-nowrap">
        <Link to="/viagens/nova">
          <Plus aria-hidden /> Criar viagem
        </Link>
      </Button>
      <Button asChild variant="contorno" tamanho="grande" className="whitespace-nowrap">
        <Link to="/convite">
          <Ticket aria-hidden /> Tenho um convite
        </Link>
      </Button>
    </div>
  );

  if (viagens.isPending) return <Carregando />;

  if (vazio)
    return (
      <Pagina>
        <div className="flex flex-col items-center gap-4 py-10 text-center">
          <Simbolo className="h-20" />
          <h1 className="font-display text-4xl leading-tight">Bora planejar a próxima?</h1>
          <p className="mb-4 max-w-md text-lg text-texto-2">Crie a viagem do grupo ou entre com o convite que a galera te mandou.</p>
          {acoes}
        </div>
      </Pagina>
    );

  return (
    <Pagina>
      {/* Título em cima e os botões embaixo: lado a lado, os dois apertavam e quebravam a linha. */}
      <div className="mb-8 flex flex-col gap-5">
        <h1 className="font-display text-4xl leading-tight sm:text-5xl">Suas viagens</h1>
        {acoes}
      </div>
      {viagens.isError ? <Aviso>{mensagemErro(viagens.error)}</Aviso> : null}
      <ul className="grid gap-4 sm:grid-cols-2">
        {lista.map((v) => (
          <li key={v.id}>
            <CartaoViagem viagem={v} />
          </li>
        ))}
      </ul>
    </Pagina>
  );
}

function CartaoViagem({ viagem }: { viagem: ViagemResumo }) {
  const pessoas = viagem.totalMembros === 1 ? "Só você por enquanto" : `${viagem.totalMembros} pessoas`;
  const plano = seloDoPlano(viagem);
  return (
    <Link
      to="/viagens/$id"
      params={{ id: viagem.id }}
      className="flex h-full flex-col gap-2 rounded-3xl border border-borda bg-white p-5 transition-colors hover:border-borda-forte"
    >
      <div className="mb-1 flex flex-wrap gap-2">
        <Selo>{contagem(viagem.dataIda, viagem.dataVolta)}</Selo>
        {viagem.papel === "organizador" ? <Selo tom="coral">Você organiza</Selo> : null}
        {plano ? <Selo tom={plano.tom}>{plano.texto}</Selo> : null}
      </div>
      <h2 className="font-display text-2xl leading-tight">{viagem.nome}</h2>
      <Linha icone={<MapPin aria-hidden className="size-4" />}>{viagem.destino}</Linha>
      <Linha icone={<CalendarDays aria-hidden className="size-4" />}>{periodo(viagem.dataIda, viagem.dataVolta)}</Linha>
      <Linha icone={<Users aria-hidden className="size-4" />}>{pessoas}</Linha>
    </Link>
  );
}

function Linha({ icone, children }: { icone: ReactNode; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-[15px] text-texto-2">
      <span className="text-texto-3">{icone}</span>
      {children}
    </p>
  );
}
