import { CircleCheck, LoaderCircle, MapPin, X } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Aviso } from "@/components/ui/app";
import { mensagemErro } from "@/lib/api";
import { LIMITE_DESTINOS, novaSessao } from "@/lib/configuracao";
import { usePaises, useSugestoesDeLugar } from "@/lib/consultas";
import type { Pais } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** Espera a pessoa parar de digitar antes de buscar. */
function useAtraso<T>(valor: T, ms = 300): T {
  const [atrasado, setAtrasado] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setAtrasado(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return atrasado;
}

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

type Opcao = { id: string; titulo: string; secundario?: string | null };

/** Campo inteligente: vai listando as opções conforme a pessoa digita. Teclado: setas, Enter e Esc. */
function Busca({
  rotulo,
  placeholder,
  texto,
  aoDigitar,
  opcoes,
  carregando,
  erro,
  aoEscolher,
  desabilitado,
  vazio = "Nada encontrado. Tente escrever de outro jeito.",
}: {
  rotulo: string;
  placeholder?: string;
  texto: string;
  aoDigitar: (t: string) => void;
  opcoes: Opcao[];
  carregando?: boolean;
  erro?: string | null;
  aoEscolher: (o: Opcao) => void;
  desabilitado?: boolean;
  vazio?: string;
}) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const mostrar = aberto && texto.trim().length >= 2;
  const escolher = (o: Opcao) => {
    aoEscolher(o);
    setAberto(false);
  };
  return (
    <div className="relative">
      <label htmlFor={id} className="mb-2 block font-bold text-grafite">
        {rotulo}
      </label>
      <div className="relative">
        <Input
          id={id}
          role="combobox"
          aria-expanded={mostrar}
          aria-controls={`${id}-lista`}
          aria-autocomplete="list"
          aria-activedescendant={mostrar && opcoes[ativo] ? `${id}-${ativo}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={texto}
          disabled={desabilitado}
          onChange={(e) => {
            aoDigitar(e.target.value);
            setAberto(true);
            setAtivo(0);
          }}
          onFocus={() => setAberto(true)}
          onBlur={() => setTimeout(() => setAberto(false), 150)}
          onKeyDown={(e) => {
            if (!mostrar) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setAtivo((a) => Math.min(a + 1, opcoes.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setAtivo((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && opcoes[ativo]) {
              e.preventDefault();
              escolher(opcoes[ativo]);
            } else if (e.key === "Escape") setAberto(false);
          }}
        />
        {carregando && mostrar ? <LoaderCircle aria-hidden className="absolute top-1/2 right-4 size-5 -translate-y-1/2 animate-spin text-texto-3" /> : null}
      </div>
      {mostrar ? (
        <ul id={`${id}-lista`} role="listbox" aria-label={rotulo} className="absolute z-20 mt-2 max-h-72 w-full overflow-auto rounded-2xl border border-borda bg-white py-1 shadow-lg">
          {erro ? (
            <li className="px-4 py-3 text-sm font-semibold text-[#7A2412]">{erro}</li>
          ) : !opcoes.length ? (
            <li className="px-4 py-3 text-sm text-texto-3">{carregando ? "Buscando…" : vazio}</li>
          ) : (
            opcoes.map((o, i) => (
              <li
                key={o.id}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === ativo}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => escolher(o)}
                onMouseEnter={() => setAtivo(i)}
                className={cn("flex min-h-11 cursor-pointer flex-col justify-center px-4 py-2", i === ativo && "bg-areia")}
              >
                <span className="font-semibold">{o.titulo}</span>
                {o.secundario ? <span className="text-sm text-texto-3">{o.secundario}</span> : null}
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}

/** País: a lista vem da API (uma vez) e o filtro é aqui, sem acento. */
function BuscaPais({ pais, aoEscolher }: { pais: Pais | null; aoEscolher: (p: Pais) => void }) {
  const paises = usePaises();
  // Enquanto a pessoa não digita, mostra o país escolhido.
  const [digitado, setTexto] = useState<string | null>(null);
  const texto = digitado ?? pais?.nome ?? "";
  const opcoes = useMemo(() => {
    const t = semAcento(texto.trim());
    return (paises.data ?? [])
      .filter((p) => semAcento(p.nome).includes(t))
      .slice(0, 8)
      .map((p) => ({ id: p.codigo, titulo: p.nome }));
  }, [paises.data, texto]);
  return (
    <Busca
      rotulo="País"
      placeholder="Ex.: Brasil"
      texto={texto}
      aoDigitar={setTexto}
      opcoes={opcoes}
      carregando={paises.isPending}
      erro={paises.isError ? mensagemErro(paises.error) : null}
      aoEscolher={(o) => {
        const p = paises.data?.find((x) => x.codigo === o.id);
        setTexto(null);
        if (p) aoEscolher(p);
      }}
    />
  );
}

/** Estado, cidade ou endereço: as sugestões vêm do Google pela API. */
function BuscaLugar({
  tipo,
  rotulo,
  placeholder,
  pais,
  estado,
  texto,
  aoDigitar,
  sessao,
  aoEscolher,
  desabilitado,
}: {
  tipo: "estado" | "cidade" | "endereco";
  rotulo: string;
  placeholder?: string;
  pais?: string;
  estado?: string;
  texto: string;
  aoDigitar: (t: string) => void;
  sessao: string;
  aoEscolher: (o: Opcao) => void;
  desabilitado?: boolean;
}) {
  const q = useAtraso(texto);
  const sugestoes = useSugestoesDeLugar({ tipo, q, pais, estado, sessao });
  return (
    <Busca
      rotulo={rotulo}
      placeholder={placeholder}
      texto={texto}
      aoDigitar={aoDigitar}
      opcoes={(sugestoes.data ?? []).map((s) => ({ id: s.id, titulo: s.texto, secundario: s.secundario }))}
      carregando={sugestoes.isFetching || q !== texto}
      erro={sugestoes.isError ? mensagemErro(sugestoes.error) : null}
      aoEscolher={aoEscolher}
      desabilitado={desabilitado}
    />
  );
}

/** Um destino escolhido na tela: o que vai para a API e o nome para mostrar. */
export type DestinoEscolhido = { lugarId: string; sessao?: string; nome: string };

/** País, estado (quando o país tem) e cidade, e a lista dos destinos escolhidos. Igual ao app. */
export function EscolherDestinos({ valor, aoMudar }: { valor: DestinoEscolhido[]; aoMudar: (d: DestinoEscolhido[]) => void }) {
  const paises = usePaises();
  const [escolhido, setPais] = useState<Pais | null>(null);
  // Começa no Brasil, que é o caso mais comum.
  const pais = escolhido ?? paises.data?.find((p) => p.codigo === "BR") ?? null;
  const [estado, setEstado] = useState<{ id: string; nome: string } | null>(null);
  const [textoEstado, setTextoEstado] = useState("");
  const [textoCidade, setTextoCidade] = useState("");
  const [sessao, setSessao] = useState(novaSessao);
  const cheio = valor.length >= LIMITE_DESTINOS;
  const precisaEstado = !!pais?.temEstado;
  // O último destino que entrou: a etiqueta aparece crescendo e o aviso de sucesso fica embaixo da busca. Igual ao app.
  const [novo, setNovo] = useState<{ lugarId: string; nome: string; ja: boolean } | null>(null);
  useEffect(() => {
    if (!novo) return;
    const t = setTimeout(() => setNovo(null), 5000);
    return () => clearTimeout(t);
  }, [novo]);
  const aviso = novo ? (
    <p key={novo.lugarId} role="status" className="flex items-center gap-2 rounded-2xl bg-piscina-claro px-3 py-2.5 font-semibold text-tinta-piscina motion-safe:animate-[surgir_220ms_ease-out]">
      <CircleCheck aria-hidden className="size-5 shrink-0" />
      {novo.ja ? `${novo.nome} já está nos destinos.` : `${novo.nome} entrou nos destinos! Quer outra cidade? É só buscar.`}
    </p>
  ) : null;

  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-1 font-bold text-grafite">Destinos</legend>
      {valor.length ? (
        <ul aria-label="Destinos escolhidos" className="flex flex-wrap gap-2">
          {valor.map((d) => (
            <li
              key={d.lugarId}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border-2 border-transparent bg-piscina-claro py-1 pl-4 text-tinta-piscina",
                novo?.lugarId === d.lugarId && "border-piscina motion-safe:animate-[crescer_420ms_cubic-bezier(0.34,1.56,0.64,1)]",
              )}
            >
              <MapPin aria-hidden className="size-4" />
              <span className="font-semibold">{d.nome}</span>
              <button
                type="button"
                aria-label={`Tirar ${d.nome}`}
                onClick={() => {
                  if (novo?.lugarId === d.lugarId) setNovo(null);
                  aoMudar(valor.filter((x) => x.lugarId !== d.lugarId));
                }}
                className="inline-flex size-11 items-center justify-center rounded-full hover:bg-white/60"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-texto-3">Ainda não sabem? Deixe em branco e escolham depois.</p>
      )}
      {cheio ? aviso : null}
      {cheio ? (
        <p className="text-sm text-texto-3">Já são {LIMITE_DESTINOS} destinos, o máximo da viagem.</p>
      ) : (
        <div className="grid gap-4 rounded-3xl border border-borda bg-white p-4 sm:grid-cols-3">
          <BuscaPais
            pais={pais}
            aoEscolher={(p) => {
              setPais(p);
              setEstado(null);
              setTextoEstado("");
              setTextoCidade("");
            }}
          />
          {precisaEstado ? (
            <BuscaLugar
              tipo="estado"
              rotulo={pais?.rotuloEstado ?? "Estado"}
              placeholder="Ex.: São Paulo"
              pais={pais?.codigo}
              texto={textoEstado}
              aoDigitar={(t) => {
                setTextoEstado(t);
                setEstado(null);
              }}
              sessao={sessao}
              aoEscolher={(o) => {
                setEstado({ id: o.id, nome: o.titulo });
                setTextoEstado(o.titulo);
                setSessao(novaSessao());
              }}
              desabilitado={!pais}
            />
          ) : null}
          <div className={precisaEstado ? "" : "sm:col-span-2"}>
            <BuscaLugar
              tipo="cidade"
              rotulo="Cidade"
              placeholder={precisaEstado && !estado ? `Escolha o ${(pais?.rotuloEstado ?? "estado").toLowerCase()} antes` : "Ex.: Ubatuba"}
              pais={pais?.codigo}
              estado={estado?.nome}
              texto={textoCidade}
              aoDigitar={setTextoCidade}
              sessao={sessao}
              aoEscolher={(o) => {
                const ja = valor.find((d) => d.lugarId === o.id);
                const nome = ja?.nome ?? (pais?.codigo === "BR" && estado ? `${o.titulo}, ${estadoSigla(o.secundario) ?? estado.nome}` : `${o.titulo}, ${pais?.nome ?? ""}`);
                if (!ja) aoMudar([...valor, { lugarId: o.id, sessao, nome }]);
                setNovo({ lugarId: o.id, nome, ja: !!ja });
                setTextoCidade("");
                setSessao(novaSessao());
              }}
              desabilitado={!pais || (precisaEstado && !estado)}
            />
          </div>
          {aviso ? <div className="sm:col-span-3">{aviso}</div> : null}
        </div>
      )}
      {paises.isError ? <Aviso>{mensagemErro(paises.error)}</Aviso> : null}
    </fieldset>
  );
}

/** "Ubatuba - SP, Brasil" → "SP" (o nome certinho vem da API depois de salvar). */
function estadoSigla(secundario: string | null | undefined) {
  const m = secundario?.match(/\b([A-Z]{2})\b/);
  return m?.[1] ?? null;
}

/** O endereço escolhido na lista (a API confere se é um endereço de verdade). */
export type EnderecoEscolhido = { lugarId: string; sessao: string; texto: string };

/** Campo inteligente do endereço da acomodação. */
export function CampoEndereco({ inicial, pais, aoEscolher, erro }: { inicial: string; pais?: string; aoEscolher: (e: EnderecoEscolhido | null) => void; erro?: string }) {
  const [texto, setTexto] = useState(inicial);
  const [sessao, setSessao] = useState(novaSessao);
  return (
    <div>
      <BuscaLugar
        tipo="endereco"
        rotulo="Endereço"
        placeholder="Rua, número e cidade"
        pais={pais}
        texto={texto}
        aoDigitar={(t) => {
          setTexto(t);
          aoEscolher(null);
        }}
        sessao={sessao}
        aoEscolher={(o) => {
          const completo = o.secundario ? `${o.titulo}, ${o.secundario}` : o.titulo;
          setTexto(completo);
          aoEscolher({ lugarId: o.id, sessao, texto: completo });
          setSessao(novaSessao());
        }}
      />
      {erro ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-[#7A2412]">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
