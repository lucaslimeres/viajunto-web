import { createFileRoute, Link } from "@tanstack/react-router";
import { MapPin, Pencil, Wifi } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Carregando, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { useCopiar } from "@/features/viagens/copiar";
import { estaVazia } from "@/features/viagens/roteiro";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useInfo, useViagem } from "@/lib/consultas";
import { contagem, diaEHora, diarias, periodo } from "@/lib/datas";
import { linkMapa, linkWhatsApp } from "@/lib/links";
import type { Horario } from "@/lib/tipos";

/** Informações da viagem, igual ao app. Quem organiza edita. */
export const Route = createFileRoute("/viagens/$id/info")({
  component: () => (
    <AreaLogada>
      <InfoDaViagem />
    </AreaLogada>
  ),
});

const cartao = "rounded-3xl border border-borda bg-white p-5";
const rotulo = "text-[13px] font-bold tracking-wide text-texto-3 uppercase";

function cartaoHorario(titulo: string, h: Horario) {
  const valor = diaEHora(h.data, h.hora);
  if (!valor && !h.nota) return null;
  return { titulo, valor: valor ?? "Combinar", detalhe: h.nota };
}

function InfoDaViagem() {
  const { id } = Route.useParams();
  const viagem = useViagem(id);
  const info = useInfo(id);
  const { copiado, copiar } = useCopiar();
  const voltar = <Voltar to="/viagens/$id" params={{ id }} rotulo="Viagem" />;

  const erro = viagem.error ?? info.error;
  if (erro)
    return (
      <Pagina>
        {voltar}
        <Aviso>{mensagemErro(erro)}</Aviso>
      </Pagina>
    );
  if (!viagem.data || !info.data) return <Carregando />;
  const v = viagem.data;
  const i = info.data;
  const organizo = v.papel === "organizador";
  const vazio = estaVazia(i);
  const noites = diarias(v.dataIda, v.dataVolta);
  const endereco = [i.endereco, i.enderecoDetalhe].filter(Boolean).join(", ");
  const cartoes = [cartaoHorario("Check-in", i.checkIn), cartaoHorario("Check-out", i.checkOut), ...i.destaques].filter((c) => !!c);

  return (
    <Pagina>
      <div className="flex items-center justify-between gap-4">
        {voltar}
        {organizo && !vazio ? (
          <Button asChild variant="contorno" tamanho="pequeno" className="mb-6">
            <Link to="/viagens/$id/editar-info" params={{ id }}>
              <Pencil aria-hidden /> Editar informações
            </Link>
          </Button>
        ) : null}
      </div>

      <section className="mb-5 flex flex-col gap-2 rounded-3xl bg-noite p-6 sm:p-8">
        <p className="text-sm font-bold tracking-wide text-coral-negativo uppercase">{v.membros.length === 1 ? "1 pessoa" : `${v.membros.length} pessoas`}</p>
        <h1 className="font-display text-4xl leading-tight text-areia">{v.nome}</h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-lavanda">
            {periodo(v.dataIda, v.dataVolta)}
            {noites > 0 ? ` · ${noites === 1 ? "1 diária" : `${noites} diárias`}` : ""}
          </p>
          <Selo tom="sol-forte">{contagem(v.dataIda, v.dataVolta)}</Selo>
        </div>
      </section>

      <div className="flex flex-col gap-4">
        {vazio ? (
          <div className={`${cartao} flex flex-col items-center gap-2 py-8 text-center`}>
            <p className="font-semibold">Ainda sem informações da viagem.</p>
            <p className="text-texto-3">
              {organizo ? "Coloque o endereço, o check-in, o Wi-Fi e as regras da casa. Todo mundo da viagem vê." : "Quem organiza ainda não preencheu o endereço, o check-in e o resto."}
            </p>
            {organizo ? (
              <Button asChild className="mt-3">
                <Link to="/viagens/$id/editar-info" params={{ id }}>
                  Preencher informações
                </Link>
              </Button>
            ) : null}
          </div>
        ) : null}

        {i.endereco ? (
          <div className={cartao}>
            <div className="mb-4 flex gap-3">
              <MapPin aria-hidden className="mt-1 size-6 shrink-0 text-link" />
              <div>
                <p className="text-lg font-bold">{i.endereco}</p>
                {i.enderecoDetalhe ? <p className="text-texto-3">{i.enderecoDetalhe}</p> : null}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Button asChild variant="piscina">
                <a href={linkMapa(endereco)} target="_blank" rel="noreferrer">
                  Abrir no mapa
                </a>
              </Button>
              <Button variant="contorno" onClick={() => void copiar("endereco", endereco)}>
                {copiado === "endereco" ? "Copiado!" : "Copiar endereço"}
              </Button>
            </div>
          </div>
        ) : null}

        {cartoes.length ? (
          <div className="grid grid-cols-2 gap-3">
            {cartoes.map((c, n) => (
              <div key={n} className={`${cartao} flex flex-col gap-1 p-4`}>
                <p className={rotulo}>{c.titulo}</p>
                <p className="text-lg font-bold">{c.valor}</p>
                {c.detalhe ? <p className="text-sm text-texto-3">{c.detalhe}</p> : null}
              </div>
            ))}
          </div>
        ) : null}

        {i.wifi.rede || i.wifi.senha ? (
          <div className={`${cartao} flex items-center gap-4`}>
            <Wifi aria-hidden className="size-6 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className={rotulo}>{i.wifi.rede ? `Wi-Fi · ${i.wifi.rede}` : "Wi-Fi"}</p>
              {i.wifi.senha ? <p className="truncate text-lg font-bold">Senha: {i.wifi.senha}</p> : <p className="text-texto-3">Sem senha</p>}
            </div>
            {i.wifi.senha ? (
              <Button variant="contorno" tamanho="pequeno" onClick={() => void copiar("wifi", i.wifi.senha!)}>
                {copiado === "wifi" ? "Copiada!" : "Copiar"}
              </Button>
            ) : null}
          </div>
        ) : null}

        {i.regras.length ? (
          <div>
            <h2 className={`${rotulo} mb-3 text-sm`}>Regras da casa</h2>
            <ul className="flex flex-wrap gap-2">
              {i.regras.map((r) => (
                <li key={r} className="rounded-full bg-sol-claro px-4 py-2 font-semibold">
                  {r}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {i.contatos.map((c, n) => {
          const whats = c.telefone ? linkWhatsApp(c.telefone) : null;
          return (
            <div key={n} className={`${cartao} flex items-center gap-4`}>
              <Avatar nome={c.nome} tamanho={48} />
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold">{c.nome}</p>
                {c.descricao ? <p className="text-sm text-texto-3">{c.descricao}</p> : null}
                {c.telefone && !whats ? <p className="text-sm text-texto-3">{c.telefone}</p> : null}
              </div>
              {whats ? (
                <Button asChild variant="grafite" tamanho="pequeno">
                  <a href={whats} target="_blank" rel="noreferrer">
                    WhatsApp
                  </a>
                </Button>
              ) : null}
            </div>
          );
        })}
      </div>
    </Pagina>
  );
}
