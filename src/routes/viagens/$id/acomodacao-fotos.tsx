import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ImagePlus, Trash2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { enviarFotoDaAcomodacao, prepararFoto, type Preparada } from "@/features/viagens/envio-fotos";
import { EscolherFotos } from "@/features/viagens/fotos";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { cabemFotos, esquemaTituloFoto, MAX_TITULO_FOTO, textoEnvioFotos } from "@/lib/configuracao";
import { useAcomodacoes, useGuardarAcomodacoes } from "@/lib/consultas";

/**
 * Pôr fotos numa acomodação (decisão 40), só quem organiza. A pessoa escolhe uma ou várias,
 * vê cada uma com o campo de título (opcional) e só então envia. Igual ao app.
 */
export const Route = createFileRoute("/viagens/$id/acomodacao-fotos")({
  validateSearch: z.object({ acomodacaoId: z.string().catch("") }),
  component: () => (
    <AreaLogada>
      <TelaFotosDaAcomodacao />
    </AreaLogada>
  ),
});

type Escolha = Preparada & { chave: string; titulo: string; erro?: string };

function TelaFotosDaAcomodacao() {
  const { id } = Route.useParams();
  const { acomodacaoId } = Route.useSearch();
  const navigate = useNavigate();
  const consulta = useAcomodacoes(id);
  const guardar = useGuardarAcomodacoes(id);
  const [lista, setLista] = useState<Escolha[]>([]);
  const [feitas, setFeitas] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const voltar = () => void navigate({ to: "/viagens/$id/acomodacao", params: { id } });
  const topo = <Voltar to="/viagens/$id/acomodacao" params={{ id }} rotulo="Voltar para a hospedagem" />;

  if (consulta.isError)
    return (
      <Pagina>
        {topo}
        <Aviso>{mensagemErro(consulta.error)}</Aviso>
      </Pagina>
    );
  if (!consulta.data) return <Carregando />;
  const a = consulta.data.acomodacoes.find((x) => x.id === acomodacaoId);
  if (!a)
    return (
      <Pagina>
        {topo}
        <Aviso>Essa hospedagem não existe mais.</Aviso>
      </Pagina>
    );
  const cabem = cabemFotos(a.fotos?.length ?? 0) - lista.length;
  const enviando = feitas !== null;
  const errosTitulo = lista.map((f) => (esquemaTituloFoto.safeParse(f.titulo).success ? undefined : `O título pode ter até ${MAX_TITULO_FOTO} letras.`));

  async function escolher(arquivos: File[]) {
    setErro(null);
    if (arquivos.length > cabem) setErro(cabem > 0 ? `Cabem só mais ${cabem} nessa hospedagem. Entraram as primeiras.` : "Essa hospedagem já tem o máximo de fotos.");
    const novas: Escolha[] = [];
    for (const arquivo of arquivos.slice(0, Math.max(0, cabem))) {
      try {
        novas.push({ ...(await prepararFoto(arquivo)), chave: `${arquivo.name}-${Math.random()}`, titulo: "" });
      } catch (e) {
        setErro(mensagemErro(e, "Não deu para ler uma das fotos. Tente outra."));
      }
    }
    setLista((l) => [...l, ...novas]);
  }

  async function enviar() {
    if (errosTitulo.some(Boolean)) return;
    setErro(null);
    setFeitas(0);
    const falharam: Escolha[] = [];
    for (const [i, f] of lista.entries()) {
      try {
        guardar(await enviarFotoDaAcomodacao(id, a!.id, f, f.titulo.trim() || null));
        URL.revokeObjectURL(f.previa);
      } catch (e) {
        falharam.push({ ...f, erro: mensagemErro(e, "Essa foto não subiu. Tente de novo.") });
      }
      setFeitas(i + 1);
    }
    setFeitas(null);
    if (!falharam.length) return voltar();
    setLista(falharam);
    setErro("Nem todas subiram. As que não foram continuam na lista; tente de novo.");
  }

  return (
    <Pagina>
      {topo}
      <h1 className="font-display text-3xl">Fotos da hospedagem</h1>
      <p className="mt-1 mb-6 text-texto-2">
        <strong>{a.nome}</strong>: o quarto, a fachada, a vista… Escolha as fotos, dê um título se quiser e envie.
      </p>
      {cabem > 0 && !enviando ? (
        <EscolherFotos aoEscolher={(f) => void escolher(f)} className="mb-6 w-full sm:w-auto">
          <span>
            <ImagePlus aria-hidden /> {lista.length ? "Escolher mais fotos" : "Escolher as fotos"}
          </span>
        </EscolherFotos>
      ) : !lista.length ? (
        <p className="mb-6 text-texto-3">Essa hospedagem já tem o máximo de fotos. Apague alguma para pôr outra.</p>
      ) : null}
      <Aviso>{erro}</Aviso>
      {lista.length ? (
        <>
          <ul className="my-6 grid gap-4 sm:grid-cols-2">
            {lista.map((f, i) => (
              <li key={f.chave} className="flex flex-col gap-3 rounded-3xl border border-borda bg-white p-4">
                <img src={f.previa} alt={`Foto ${i + 1} escolhida`} className="aspect-[4/3] w-full rounded-2xl bg-borda object-cover" />
                <div className="flex items-end gap-2">
                  <Campo
                    className="min-w-0 flex-1"
                    rotulo={`Título da foto ${i + 1} (opcional)`}
                    placeholder="Ex.: Quarto do casal"
                    value={f.titulo}
                    maxLength={MAX_TITULO_FOTO + 10}
                    disabled={enviando}
                    erro={errosTitulo[i]}
                    onChange={(e) => {
                      const t = e.target.value;
                      setLista((l) => l.map((x) => (x.chave === f.chave ? { ...x, titulo: t } : x)));
                    }}
                  />
                  <button
                    type="button"
                    aria-label={`Tirar a foto ${i + 1} da lista`}
                    disabled={enviando}
                    onClick={() => {
                      URL.revokeObjectURL(f.previa);
                      setLista((l) => l.filter((x) => x.chave !== f.chave));
                    }}
                    className="mb-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-borda-forte text-link hover:border-link disabled:opacity-60"
                  >
                    <Trash2 aria-hidden className="size-5" />
                  </button>
                </div>
                {f.erro ? <p className="font-semibold text-link">{f.erro}</p> : null}
              </li>
            ))}
          </ul>
          <Button tamanho="grande" className="w-full sm:w-auto" disabled={enviando || errosTitulo.some(Boolean)} onClick={() => void enviar()}>
            {textoEnvioFotos(lista.length, feitas)}
          </Button>
        </>
      ) : null}
    </Pagina>
  );
}
