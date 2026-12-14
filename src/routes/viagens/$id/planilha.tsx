import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { Download, FileSpreadsheet, Sparkles } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { ErroOuPlano } from "@/features/viagens/planos";
import { Voltar } from "@/features/viagens/voltar";
import { ApiError, mensagemErro } from "@/lib/api";
import { useFormatoPlanilha, useImportarLista } from "@/lib/consultas";
import { ACEITA_XLSX, baixarModelo, conferirArquivo, paraBase64 } from "@/lib/planilha";

/**
 * Subir a lista de compras numa planilha (2.1, planos pagos, só quem organiza). O formato vem da
 * API: só Excel (.xlsx), com as colunas na ordem certa. Qualquer outra coisa volta com o motivo.
 * Igual ao app.
 */
export const Route = createFileRoute("/viagens/$id/planilha")({
  component: () => (
    <AreaLogada>
      <TelaPlanilha />
    </AreaLogada>
  ),
});

function TelaPlanilha() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const formato = useFormatoPlanilha(id);
  const importar = useImportarLista(id);
  const modelo = useMutation({ mutationFn: () => baixarModelo(id) });
  const [erro, setErro] = useState<unknown>(null);
  const [importados, setImportados] = useState<number | null>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const idEntrada = useId();

  async function escolher(arquivo: File | undefined) {
    if (entrada.current) entrada.current.value = "";
    if (!arquivo) return;
    setErro(null);
    setImportados(null);
    const problema = conferirArquivo(arquivo.name, arquivo.size);
    if (problema) return setErro(new ApiError(400, problema, "dados_invalidos"));
    importar.mutate(await paraBase64(arquivo), { onSuccess: (r) => setImportados(r.importados), onError: setErro });
  }

  const f = formato.data;
  return (
    <Pagina>
      <Voltar to="/viagens/$id/compras" params={{ id }} rotulo="Lista de compras" />
      <h1 className="font-display mb-3 text-4xl leading-tight">Já tem a lista pronta?</h1>
      <p className="mb-8 max-w-2xl text-texto-2">
        Suba uma planilha em Excel (.xlsx) e os itens entram no fim da lista. Se alguma linha estiver fora do padrão, nada entra e a gente diz onde corrigir.
      </p>
      {formato.isError ? (
        <Aviso>{mensagemErro(formato.error)}</Aviso>
      ) : !f ? (
        <Carregando />
      ) : (
        <>
          {!f.liberado ? (
            <div className="mb-8 flex max-w-2xl flex-col gap-3 rounded-3xl border border-borda bg-white p-5">
              <p className="flex items-center gap-2 font-bold">
                <Sparkles aria-hidden className="size-5" /> Subir a lista é dos planos pagos
              </p>
              <Button asChild variant="grafite" className="self-start">
                <Link to="/viagens/$id/plano" params={{ id }}>
                  Ver planos
                </Link>
              </Button>
            </div>
          ) : !f.podeEnviar ? (
            <p className="mb-8 text-texto-3">Só quem organiza sobe a lista.</p>
          ) : null}

          <h2 className="mb-3 text-xl font-bold">As colunas, nesta ordem</h2>
          <ol className="mb-3 flex max-w-2xl flex-col gap-3">
            {f.colunas.map((c, i) => (
              <li key={c.titulo} className="flex items-start gap-3 rounded-3xl border border-borda bg-white p-4">
                <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-noite font-bold text-areia">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="min-w-0">
                  <span className="block font-bold">
                    <span className="sr-only">Coluna {String.fromCharCode(65 + i)}: </span>
                    {c.titulo}
                    <span className="text-sm font-normal text-texto-3">{c.obrigatoria ? " · obrigatória" : " · opcional"}</span>
                  </span>
                  <span className="block text-texto-2">{c.ajuda}</span>
                  <span className="block text-sm text-texto-3">Ex.: {c.exemplo}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mb-8 max-w-2xl text-sm text-texto-3">
            Na primeira aba, com esses títulos na linha 1 e um item por linha, a partir da linha 2. Nada depois da coluna {String.fromCharCode(64 + f.colunas.length)}. Até{" "}
            {f.maximoItens} itens e 1 MB.
          </p>

          <div className="flex max-w-2xl flex-col gap-3 sm:flex-row">
            <Button variant="contorno" disabled={modelo.isPending} onClick={() => modelo.mutate()}>
              <Download aria-hidden /> Baixar o modelo
            </Button>
            {f.liberado && f.podeEnviar ? (
              <>
                <input ref={entrada} id={idEntrada} type="file" accept={ACEITA_XLSX} className="sr-only" aria-label="Planilha da lista" onChange={(e) => void escolher(e.target.files?.[0])} />
                <Button disabled={importar.isPending} onClick={() => entrada.current?.click()}>
                  <FileSpreadsheet aria-hidden /> {importar.isPending ? "Subindo…" : "Escolher a planilha"}
                </Button>
              </>
            ) : null}
          </div>
          <div className="mt-4 flex max-w-2xl flex-col gap-3">
            {modelo.isError ? <Aviso>{mensagemErro(modelo.error)}</Aviso> : null}
            {erro ? <ErroOuPlano erro={erro} viagemId={id} /> : null}
            {importados !== null ? (
              <div role="status" className="flex flex-col gap-3 rounded-3xl bg-piscina-claro p-5 text-tinta-piscina">
                <p className="font-bold">Lista atualizada! {importados === 1 ? "1 item entrou na lista." : `${importados} itens entraram na lista.`}</p>
                <Button variant="piscina" className="self-start" onClick={() => void navigate({ to: "/viagens/$id/compras", params: { id } })}>
                  Ver a lista
                </Button>
              </div>
            ) : null}
          </div>
        </>
      )}
    </Pagina>
  );
}
