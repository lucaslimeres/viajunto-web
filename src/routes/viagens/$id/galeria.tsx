import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, Ellipsis, Images, Upload } from "lucide-react";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Avatar, Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { AbasViagem } from "@/features/viagens/abas";
import { baixarTodas, textoBaixadas } from "@/features/viagens/baixar-fotos";
import {
  enviarNaGaleria,
  limparAndamento,
  useAndamento,
} from "@/features/viagens/envio-fotos";
import { AvisoEnvio, Curtir, EscolherFotos, Miniatura } from "@/features/viagens/fotos";
import { VisualizadorFotos } from "@/features/viagens/visualizador";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { chaves, useCurtir, useFotos, useFotosDaGalera } from "@/lib/consultas";
import { filtrar, filtrosDaGaleria, quandoFoi, resumoGaleria, textoDaFoto } from "@/lib/fotos";
import type { Foto } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** Galeria da viagem (1.7): as fotos de todo mundo, por dia ou as favoritas, e o envio de várias de uma vez. Igual à aba do app. */
export const Route = createFileRoute("/viagens/$id/galeria")({
  component: () => (
    <AreaLogada>
      <TelaGaleria />
    </AreaLogada>
  ),
});

function TelaGaleria() {
  const { id } = Route.useParams();
  const fotos = useFotos(id);
  const qc = useQueryClient();
  const andamento = useAndamento(id);
  const [filtro, setFiltro] = useState("todas");
  const [baixando, setBaixando] = useState<{ feitas: number; total: number } | null>(null);
  const [resultado, setResultado] = useState<{ ok: boolean; texto: string } | null>(null);
  async function baixar() {
    if (baixando) return;
    setResultado(null);
    try {
      const n = await baixarTodas(id, (feitas, total) => setBaixando({ feitas, total }));
      setResultado({ ok: true, texto: textoBaixadas(n) });
    } catch (e) {
      setResultado({ ok: false, texto: mensagemErro(e) });
    } finally {
      setBaixando(null);
    }
  }
  const enviar = (arquivos: File[]) =>
    enviarNaGaleria(
      id,
      arquivos,
      () =>
        void qc.invalidateQueries({ queryKey: chaves.fotos(id), exact: true }),
    );
  const g = fotos.data;

  return (
    <Pagina>
      <Voltar to="/viagens" rotulo="Suas viagens" />
      <AbasViagem id={id} atual="galeria" />
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl leading-tight">Galeria</h1>
          {g?.total ? (
            <p className="text-texto-2">{resumoGaleria(g.total, g.pessoas)}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 gap-2">
          {g?.total ? (
            <Button
              variant="contorno"
              aria-label="Baixar todas as fotos"
              aria-busy={!!baixando}
              disabled={!!baixando}
              onClick={() => void baixar()}
            >
              <Download aria-hidden />
              <span className="hidden sm:inline">Baixar todas</span>
            </Button>
          ) : null}
          <EscolherFotos aoEscolher={enviar} variant="grafite">
            <Upload aria-hidden /> Enviar fotos
          </EscolherFotos>
        </div>
      </div>
      {baixando ? (
        <p role="status" className="mb-5 text-sm text-texto-2">
          Baixando: {baixando.feitas} de {baixando.total}…
        </p>
      ) : resultado ? (
        <p
          role="status"
          className={cn("mb-5 text-sm font-semibold", resultado.ok ? "text-texto-2" : "text-link")}
        >
          {resultado.texto}
        </p>
      ) : null}
      {andamento ? (
        <div className="mb-5">
          <AvisoEnvio
            andamento={andamento}
            aoFechar={() => limparAndamento(id)}
          />
        </div>
      ) : null}
      {fotos.isError ? (
        <Aviso>{mensagemErro(fotos.error)}</Aviso>
      ) : !g ? (
        <Carregando />
      ) : g.total ? (
        <Grade
          viagemId={id}
          fotos={g.fotos}
          filtro={filtro}
          aoFiltrar={setFiltro}
        />
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-[20px] border border-borda bg-white px-6 py-8 text-center">
          <span className="flex size-12 items-center justify-center rounded-[14px] bg-coral-claro">
            <Images aria-hidden className="size-6" />
          </span>
          <p className="font-bold">Nenhuma foto ainda</p>
          <p className="text-sm text-texto-3">
            Junta as fotos de todo mundo num lugar só. Quem está na viagem vê e
            curte.
          </p>
          <EscolherFotos aoEscolher={enviar} className="mt-2 self-stretch">
            Enviar as primeiras
          </EscolherFotos>
        </div>
      )}
    </Pagina>
  );
}

function Grade({
  viagemId,
  fotos,
  filtro,
  aoFiltrar,
}: {
  viagemId: string;
  fotos: Foto[];
  filtro: string;
  aoFiltrar: (f: string) => void;
}) {
  const filtros = filtrosDaGaleria(fotos);
  /** A foto aberta no pop-up (decisão 45), pela posição na lista filtrada. */
  const [aberta, setAberta] = useState<number | null>(null);
  const curtir = useCurtir(viagemId);
  const fotoDe = useFotosDaGalera(viagemId);
  const atual = filtros.some((f) => f.valor === filtro) ? filtro : "todas";
  const lista = filtrar(fotos, atual);
  return (
    <>
      <VisualizadorFotos
        fotos={lista}
        inicio={aberta}
        aoFechar={() => setAberta(null)}
        rotulo={(f) => textoDaFoto(f)}
        rodape={(f) => (
          <>
            {f.legenda ? <p className="text-areia">{f.legenda}</p> : null}
            <div className="flex items-center gap-3 rounded-[20px] bg-areia p-2.5 text-grafite">
              <Avatar nome={f.autor.nome} foto={fotoDe(f.autor.id)} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{f.autor.voce ? `${f.autor.nome} (você)` : f.autor.nome}</p>
                <p className="truncate text-sm text-texto-3">{quandoFoi(f)}</p>
              </div>
              <Curtir foto={f} deitado ocupado={curtir.isPending} aoCurtir={() => curtir.mutate({ fotoId: f.id, curtir: !f.curti })} />
              <Link
                to="/viagens/$id/foto"
                params={{ id: viagemId }}
                search={{ fotoId: f.id }}
                aria-label="Mais opções da foto"
                className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-borda"
              >
                <Ellipsis aria-hidden className="size-6" />
              </Link>
            </div>
          </>
        )}
      />
      <div
        role="tablist"
        aria-label="Filtrar fotos"
        className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1"
      >
        {filtros.map((f) => (
          <button
            key={f.valor}
            type="button"
            role="tab"
            aria-selected={f.valor === atual}
            onClick={() => aoFiltrar(f.valor)}
            className={cn(
              "min-h-11 shrink-0 rounded-full border-[1.5px] px-[18px] font-semibold",
              f.valor === atual
                ? "border-grafite bg-noite text-areia"
                : "border-borda-forte bg-white hover:border-grafite",
            )}
          >
            {f.titulo}
          </button>
        ))}
      </div>
      {lista.length ? (
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
          {lista.map((f, i) => (
            <li key={f.id}>
              <Miniatura viagemId={viagemId} foto={f} aoAbrir={() => setAberta(i)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-texto-3">
          {atual === "favoritas"
            ? "Toque no coração das fotos que você mais gostar: elas aparecem aqui."
            : "Nenhuma foto nesse dia."}
        </p>
      )}
    </>
  );
}
