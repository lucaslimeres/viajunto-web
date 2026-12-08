import { createFileRoute } from "@tanstack/react-router";
import { BellRing, MapPin } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useMudarPreferencia, usePreferenciasNotificacoes } from "@/lib/consultas";
import { periodo } from "@/lib/datas";

/**
 * O que chega no celular (decisão 33): a chave geral da conta e cada viagem. Silenciar uma viagem
 * tira só os avisos dela do celular; a lista continua mostrando tudo. Igual ao app.
 */
export const Route = createFileRoute("/notificacoes/preferencias")({
  component: () => (
    <AreaLogada>
      <TelaPreferencias />
    </AreaLogada>
  ),
});

function TelaPreferencias() {
  const prefs = usePreferenciasNotificacoes();
  const mudar = useMudarPreferencia();

  return (
    <Pagina>
      <Voltar to="/notificacoes" rotulo="Notificações" />
      <h1 className="font-display mb-3 text-4xl leading-tight">Preferências</h1>
      <p className="mb-6 text-texto-2">Escolha o que chega no seu celular. Aqui no site, tudo continua na lista de notificações.</p>
      <Aviso>{mudar.isError ? mensagemErro(mudar.error) : null}</Aviso>
      {prefs.isError ? (
        <Aviso>{mensagemErro(prefs.error)}</Aviso>
      ) : !prefs.data ? (
        <Carregando />
      ) : (
        <div className="flex flex-col gap-8">
          <div className="flex items-center gap-3 rounded-3xl border border-borda bg-white p-5">
            <BellRing aria-hidden className="size-6 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block font-bold">Avisos no celular</span>
              <span className="block text-sm text-texto-3">{prefs.data.celular ? "Ligados. Desligue para não receber nada no celular." : "Desligados: nada chega no celular, de nenhuma viagem."}</span>
            </span>
            <Chave rotulo="Avisos no celular" ligada={prefs.data.celular} aoMudar={(celular) => mudar.mutate({ celular })} />
          </div>

          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-bold">Por viagem</h2>
            {prefs.data.viagens.length === 0 ? (
              <p className="text-texto-3">Você ainda não está em nenhuma viagem.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-borda rounded-3xl border border-borda bg-white">
                {prefs.data.viagens.map((v) => (
                  <li key={v.id} className="flex items-center gap-3 px-5 py-3">
                    <MapPin aria-hidden className="size-5 shrink-0 text-texto-3" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{v.nome}</span>
                      <span className="block text-sm text-texto-3">{v.ligadas ? periodo(v.dataIda, v.dataVolta) : "Em silêncio no celular"}</span>
                    </span>
                    <Chave rotulo={`Avisos de ${v.nome}`} ligada={v.ligadas} desativada={!prefs.data.celular} aoMudar={(ligadas) => mudar.mutate({ viagemId: v.id, ligadas })} />
                  </li>
                ))}
              </ul>
            )}
            {!prefs.data.celular ? <p className="text-sm text-texto-3">Ligue os avisos no celular para escolher por viagem.</p> : null}
          </section>
        </div>
      )}
    </Pagina>
  );
}

function Chave({ rotulo, ligada, desativada = false, aoMudar }: { rotulo: string; ligada: boolean; desativada?: boolean; aoMudar: (ligada: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={ligada} aria-label={rotulo} disabled={desativada} onClick={() => aoMudar(!ligada)} className="inline-flex min-h-11 shrink-0 items-center px-1 disabled:cursor-not-allowed disabled:opacity-50">
      <span className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${ligada ? "bg-piscina" : "bg-borda-forte"}`}>
        <span className={`size-5 rounded-full bg-white shadow transition-transform ${ligada ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}
