import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Download, Flag, Trash2, Trophy } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Avatar, Aviso, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { baixarFoto } from "@/features/viagens/baixar-fotos";
import { Curtir } from "@/features/viagens/fotos";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useCurtir, useExcluirFoto, useFoto, useFotosDaGalera } from "@/lib/consultas";
import { quandoFoi, textoDaFoto } from "@/lib/fotos";

/** Uma foto da galeria (1.7): curtir, apagar (quem enviou ou quem organiza) e denunciar. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/foto")({
  validateSearch: z.object({ fotoId: z.string().catch("") }),
  component: () => (
    <AreaLogada>
      <TelaFoto />
    </AreaLogada>
  ),
});

function TelaFoto() {
  const { id } = Route.useParams();
  const fotoDe = useFotosDaGalera(id);
  const { fotoId } = Route.useSearch();
  const navegar = useNavigate();
  const foto = useFoto(id, fotoId);
  const curtir = useCurtir(id);
  const excluir = useExcluirFoto(id);
  const [baixando, setBaixando] = useState(false);
  const [erroBaixar, setErroBaixar] = useState<string | null>(null);
  const f = foto.data;
  const voltar = (
    <Voltar to="/viagens/$id/galeria" params={{ id }} rotulo="Galeria" />
  );

  if (foto.isError && !f)
    return (
      <Pagina>
        {voltar}
        <Aviso>{mensagemErro(foto.error)}</Aviso>
      </Pagina>
    );
  if (!f) return <Carregando />;

  return (
    <Pagina>
      <div className="flex items-start justify-between gap-4">
        {voltar}
        <div className="flex gap-2">
          <Button
            variant="contorno"
            tamanho="pequeno"
            aria-label="Baixar a foto"
            aria-busy={baixando}
            disabled={baixando}
            onClick={() => {
              setBaixando(true);
              setErroBaixar(null);
              baixarFoto(id, f.id)
                .catch((e: unknown) => setErroBaixar(mensagemErro(e)))
                .finally(() => setBaixando(false));
            }}
          >
            <Download aria-hidden />
          </Button>
          {!f.autor.voce ? (
            <Button asChild variant="contorno" tamanho="pequeno">
              <Link
                to="/denunciar"
                search={{
                  alvo: "foto",
                  viagemId: id,
                  fotoId: f.id,
                  usuarioId: f.autor.id,
                  nome: f.autor.nome,
                }}
                aria-label="Denunciar a foto"
              >
                <Flag aria-hidden />
              </Link>
            </Button>
          ) : null}
          {f.podeApagar ? (
            <Confirmar
              gatilho={
                <Button
                  variant="contorno"
                  tamanho="pequeno"
                  aria-label="Apagar a foto"
                >
                  <Trash2 aria-hidden className="text-link" />
                </Button>
              }
              titulo="Apagar a foto?"
              texto={
                f.desafio
                  ? "Ela sai da galeria e deixa de valer como prova do desafio."
                  : "Ela sai da galeria para todo mundo."
              }
              confirmar="Apagar"
              aoConfirmar={() =>
                excluir.mutate(f.id, {
                  onSuccess: () =>
                    void navegar({
                      to: "/viagens/$id/galeria",
                      params: { id },
                    }),
                })
              }
            />
          ) : null}
        </div>
      </div>
      <div className="flex max-w-2xl flex-col gap-5">
        {erroBaixar ? <Aviso>{erroBaixar}</Aviso> : null}
        <img
          src={f.urlGrande}
          alt={textoDaFoto(f)}
          width={f.largura}
          height={f.altura}
          className="max-h-[75vh] w-full rounded-[20px] bg-borda object-contain"
        />
        <div className="flex items-center gap-3">
          <Avatar nome={f.autor.nome} foto={fotoDe(f.autor.id)} />
          <div className="flex-1">
            <p className="font-bold">
              {f.autor.voce ? `${f.autor.nome} (você)` : f.autor.nome}
            </p>
            <p className="text-sm text-texto-3">{quandoFoi(f)}</p>
          </div>
          <Curtir
            foto={f}
            deitado
            ocupado={curtir.isPending}
            aoCurtir={() => curtir.mutate({ fotoId: f.id, curtir: !f.curti })}
          />
        </div>
        {f.legenda ? <p className="text-[17px]">{f.legenda}</p> : null}
        {f.desafio ? (
          <Link
            to="/viagens/$id/desafios/$desafioId"
            params={{ id, desafioId: f.desafio.id }}
            className="flex min-h-13 items-center gap-2.5 rounded-[18px] bg-sol-claro px-4 font-semibold hover:bg-sol"
          >
            <Trophy aria-hidden className="size-5" /> Prova do desafio "
            {f.desafio.titulo}"
          </Link>
        ) : null}
        <Aviso>
          {(curtir.error ?? excluir.error)
            ? mensagemErro(curtir.error ?? excluir.error)
            : null}
        </Aviso>
      </div>
    </Pagina>
  );
}
