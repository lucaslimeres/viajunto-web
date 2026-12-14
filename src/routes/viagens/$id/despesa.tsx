import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Campo, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AreaLogada } from "@/features/conta/area-logada";
import { Marcar, Pilulas } from "@/features/viagens/contas";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useCategorias, useContas, useDespesa, useExcluirDespesa, useGrupos, useSalvarDespesa, useSimulacao, useViagem } from "@/lib/consultas";
import { digitosParaValor, reais } from "@/lib/dinheiro";
import { CATEGORIAS_DESPESA, DIVISOES, esquemaCategoriaNome, esquemaDescricaoDespesa, VALOR_MAXIMO } from "@/lib/esquemas";
import { cn } from "@/lib/utils";
import type { CategoriaDespesa, DadosDespesa, DetalheDespesa, Divisao, Membro } from "@/lib/tipos";

/** Nova despesa ou edição (`?despesaId=`). A divisão mostrada é a que a API calcula. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/despesa")({
  validateSearch: z.object({ despesaId: z.string().optional().catch(undefined) }),
  component: () => (
    <AreaLogada>
      <TelaDespesa />
    </AreaLogada>
  ),
});

function TelaDespesa() {
  const { id } = Route.useParams();
  const { despesaId } = Route.useSearch();
  const viagem = useViagem(id);
  const despesa = useDespesa(id, despesaId);
  const erro = viagem.error ?? despesa.error;
  const voltar = <Voltar to="/viagens/$id/contas" params={{ id }} rotulo="Contas" />;
  if (erro)
    return (
      <Pagina>
        {voltar}
        <Aviso>{mensagemErro(erro)}</Aviso>
      </Pagina>
    );
  if (!viagem.data || (despesaId && !despesa.data)) return <Carregando />;
  return (
    <Pagina>
      {voltar}
      <Formulario key={despesaId ?? "nova"} viagemId={id} membros={viagem.data.membros} despesa={despesa.data} />
    </Pagina>
  );
}

const soNumeros = (t: string) => t.replace(/\D/g, "").replace(/^0+/, "").slice(0, 8);

type UsoCofrinho = "nao" | "tudo" | "parte";
const USOS_COFRINHO = [
  { valor: "nao", titulo: "Não" },
  { valor: "tudo", titulo: "Tudo" },
  { valor: "parte", titulo: "Uma parte" },
] as const;

function Formulario({ viagemId, membros, despesa }: { viagemId: string; membros: Membro[]; despesa?: DetalheDespesa }) {
  const navigate = useNavigate();
  const eu = membros.find((m) => m.voce)!;
  const todos = membros.map((m) => m.id);
  const grupos = useGrupos(viagemId).data ?? [];
  const salvar = useSalvarDespesa(viagemId, despesa?.id);
  const excluir = useExcluirDespesa(viagemId);

  const [digitos, setDigitos] = useState(despesa ? String(despesa.valor) : "");
  const [descricao, setDescricao] = useState(despesa?.descricao ?? "");
  const [categoria, setCategoria] = useState<CategoriaDespesa>(despesa?.categoria ?? "mercado");
  const [categoriaNome, setCategoriaNome] = useState(despesa?.categoriaNome ?? "");
  const categorias = useCategorias(viagemId).data ?? [];
  const nomeOk = esquemaCategoriaNome.safeParse(categoriaNome);
  const [pagoPor, setPagoPor] = useState(despesa?.pagoPor.id ?? eu.id);
  const [divisao, setDivisao] = useState<Divisao>(despesa?.divisao ?? "igual");
  const [participantes, setParticipantes] = useState<string[]>(despesa && despesa.divisao !== "igual" ? despesa.partes.map((p) => p.pessoa.id) : todos);
  const [grupoId, setGrupoId] = useState<string | null>(despesa?.grupoId ?? null);
  const [valores, setValores] = useState<Record<string, string>>(() =>
    Object.fromEntries(despesa?.divisao === "valores" ? despesa.partes.map((p) => [p.pessoa.id, String(p.valor)]) : []),
  );
  // O cofrinho (2.1): a despesa pode sair toda ou em parte do dinheiro que a galera juntou.
  const cofrinho = useContas(viagemId).data?.cofrinho ?? null;
  const jaUsado = despesa?.cofrinho ?? 0;
  const [usoCofrinho, setUsoCofrinho] = useState<UsoCofrinho>(!jaUsado ? "nao" : despesa && jaUsado >= despesa.valor ? "tudo" : "parte");
  const [digitosCofrinho, setDigitosCofrinho] = useState(jaUsado && !(despesa && jaUsado >= despesa.valor) ? String(jaUsado) : "");
  const mostrarCofrinho = !!cofrinho || jaUsado > 0;
  const noCofrinho = (cofrinho?.disponivel ?? 0) + jaUsado;
  const [enviou, setEnviou] = useState(false);

  const valor = Number(digitos || 0);
  const doCofrinho = usoCofrinho === "tudo" ? valor : usoCofrinho === "parte" ? Number(digitosCofrinho || 0) : 0;
  const erroCofrinho =
    usoCofrinho === "parte" && !doCofrinho ? "Diga quanto saiu do cofrinho." : doCofrinho > valor ? "Do cofrinho só dá para tirar até o valor da despesa." : undefined;
  const descricaoOk = esquemaDescricaoDespesa.safeParse(descricao);
  const erroValor = !valor ? "Informe o valor da despesa." : valor > VALOR_MAXIMO ? `O máximo por despesa é ${reais(VALOR_MAXIMO)}.` : undefined;

  const dados = useMemo<DadosDespesa | null>(() => {
    if (!valor || valor > VALOR_MAXIMO || !descricaoOk.success) return null;
    if (!nomeOk.success) return null;
    if (erroCofrinho) return null;
    const base = {
      descricao: descricaoOk.data,
      valor,
      categoria,
      ...(categoria === "outro" && nomeOk.data ? { categoriaNome: nomeOk.data } : {}),
      pagoPor,
      divisao,
      ...(doCofrinho ? { cofrinho: doCofrinho } : {}),
    };
    if (divisao === "igual") return base;
    if (divisao === "participantes") return participantes.length ? { ...base, participantes, grupoId } : null;
    const lista = Object.entries(valores)
      .filter(([, v]) => Number(v) > 0)
      .map(([usuarioId, v]) => ({ usuarioId, valor: Number(v) }));
    return lista.length ? { ...base, valores: lista } : null;
  }, [valor, descricaoOk.success, descricaoOk.data, nomeOk.success, nomeOk.data, categoria, pagoPor, divisao, participantes, grupoId, valores, doCofrinho, erroCofrinho]);

  // Espera a pessoa parar de digitar antes de perguntar a divisão para a API.
  const [dadosSimulados, setDadosSimulados] = useState(dados);
  useEffect(() => {
    const t = setTimeout(() => setDadosSimulados(dados), 350);
    return () => clearTimeout(t);
  }, [dados]);
  const simulacao = useSimulacao(viagemId, dadosSimulados);
  const partes = simulacao.data?.partes.filter((p) => p.valor > 0) ?? [];
  const iguais = partes.length > 0 && partes.every((p) => p.valor === partes[0]!.valor);
  const irParaContas = () => void navigate({ to: "/viagens/$id/contas", params: { id: viagemId } });

  function alternar(usuarioId: string) {
    setGrupoId(null);
    setParticipantes((atual) => (atual.includes(usuarioId) ? atual.filter((u) => u !== usuarioId) : [...atual, usuarioId]));
  }

  return (
    <>
      <h1 className="font-display mb-8 text-4xl leading-tight">{despesa ? "Editar despesa" : "Nova despesa"}</h1>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setEnviou(true);
          if (dados) salvar.mutate(dados, { onSuccess: irParaContas });
        }}
        className="flex flex-col gap-6"
      >
        <Campo
          rotulo="Valor (R$)"
          placeholder="0,00"
          inputMode="numeric"
          value={digitosParaValor(digitos)}
          onChange={(e) => setDigitos(soNumeros(e.target.value))}
          erro={enviou ? erroValor : undefined}
          className="[&_input]:text-3xl [&_input]:font-bold"
        />
        <Campo
          rotulo="Descrição"
          placeholder="Mercado da chegada"
          maxLength={60}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          erro={enviou && !descricaoOk.success ? descricaoOk.error.issues[0]?.message : undefined}
        />
        <Pilulas rotulo="Categoria" opcoes={CATEGORIAS_DESPESA} valor={categoria} aoMudar={setCategoria} />
        {categoria === "outro" ? (
          <div className="flex flex-col gap-2.5">
            {categorias.length ? (
              <div className="flex flex-wrap gap-2">
                {categorias.map((c) => {
                  const escolhida = c.toLowerCase() === categoriaNome.trim().toLowerCase();
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Categoria ${c}`}
                      aria-pressed={escolhida}
                      onClick={() => setCategoriaNome(escolhida ? "" : c)}
                      className={cn("min-h-11 rounded-full border-[1.5px] px-3.5 text-sm font-semibold", escolhida ? "border-piscina bg-piscina-claro text-tinta-piscina" : "border-borda-forte bg-white hover:bg-areia")}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            ) : null}
            <Campo
              rotulo="Nome da categoria (opcional)"
              placeholder="Ex.: Passeios"
              maxLength={30}
              value={categoriaNome}
              onChange={(e) => setCategoriaNome(e.target.value)}
              erro={!nomeOk.success ? nomeOk.error.issues[0]?.message : undefined}
            />
            <p className="text-sm text-texto-3">A categoria fica para a viagem toda: a galera pode usar nas próximas despesas.</p>
          </div>
        ) : null}
        {mostrarCofrinho ? (
          <div className="flex flex-col gap-2.5">
            <Pilulas rotulo="Saiu do cofrinho?" opcoes={USOS_COFRINHO} valor={usoCofrinho} aoMudar={setUsoCofrinho} />
            {usoCofrinho === "parte" ? (
              <Campo
                rotulo="Quanto saiu do cofrinho (R$)"
                placeholder="0,00"
                inputMode="numeric"
                value={digitosParaValor(digitosCofrinho)}
                onChange={(e) => setDigitosCofrinho(soNumeros(e.target.value))}
                erro={enviou || doCofrinho > valor ? erroCofrinho : undefined}
              />
            ) : null}
            <p className="text-sm text-texto-3">
              {`O cofrinho tem ${reais(Math.max(noCofrinho, 0))}.`}
              {usoCofrinho === "parte" && doCofrinho && doCofrinho < valor ? ` O resto (${reais(valor - doCofrinho)}) fica com quem pagou.` : ""}
            </p>
          </div>
        ) : null}
        <Pilulas
          rotulo={usoCofrinho === "tudo" ? "Quem pagou com o dinheiro do cofrinho" : "Quem pagou"}
          opcoes={membros.map((m) => ({ valor: m.id, titulo: m.voce ? "Você" : m.nome }))}
          valor={pagoPor}
          aoMudar={setPagoPor}
        />
        <Pilulas rotulo="Como dividir" opcoes={DIVISOES} valor={divisao} aoMudar={setDivisao} />

        {divisao === "participantes" ? (
          <div className="flex flex-col gap-3">
            {grupos.length ? (
              <Pilulas
                rotulo="Usar um grupo"
                opcoes={grupos.map((g) => ({ valor: g.id, titulo: `${g.nome} (${g.membros.length})` }))}
                valor={grupoId}
                aoMudar={(gid) => {
                  const g = grupos.find((x) => x.id === gid)!;
                  setGrupoId(g.id);
                  setParticipantes(g.membros.filter((u) => todos.includes(u)));
                }}
              />
            ) : null}
            <Link to="/viagens/$id/grupos" params={{ id: viagemId }} className="inline-flex min-h-11 items-center self-start font-bold text-link hover:underline">
              {grupos.length ? "Mexer nos grupos" : "Criar um grupo, como Quem bebe"}
            </Link>
            <fieldset>
              <legend className="mb-1 font-bold">Quem participou</legend>
              {membros.map((m) => (
                <Marcar key={m.id} rotulo={m.voce ? `${m.nome} (você)` : m.nome} valor={participantes.includes(m.id)} aoMudar={() => alternar(m.id)} />
              ))}
            </fieldset>
            {enviou && !participantes.length ? <Aviso>Escolha quem participou.</Aviso> : null}
          </div>
        ) : null}

        {divisao === "valores" ? (
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 font-bold">Quanto ficou para cada um</legend>
            {membros.map((m) => (
              <div key={m.id} className="flex items-center gap-3">
                <Avatar nome={m.nome} tamanho={32} foto={m.foto} />
                <span className="flex-1 min-w-0 [overflow-wrap:anywhere] font-semibold">{m.voce ? `${m.nome} (você)` : m.nome}</span>
                <Input
                  aria-label={`Valor de ${m.nome}`}
                  className="w-36"
                  placeholder="0,00"
                  inputMode="numeric"
                  value={digitosParaValor(valores[m.id] ?? "")}
                  onChange={(e) => setValores((v) => ({ ...v, [m.id]: soNumeros(e.target.value) }))}
                />
              </div>
            ))}
          </fieldset>
        ) : null}

        <div aria-live="polite">
          {dados && simulacao.isError ? <Aviso>{mensagemErro(simulacao.error)}</Aviso> : null}
          {dados && !simulacao.isError && partes.length ? (
            <div className="rounded-2xl bg-piscina-claro p-4 text-tinta-piscina">
              {iguais ? (
                <p className="font-bold">
                  Entre {partes.length} {partes.length === 1 ? "pessoa" : "pessoas"}: {reais(partes[0]!.valor)} cada
                </p>
              ) : (
                <>
                  <p className="mb-2 font-bold">Fica assim</p>
                  <ul className="flex flex-col gap-1">
                    {partes.map((p) => (
                      <li key={p.pessoa.id} className="flex justify-between gap-3">
                        <span className="min-w-0 [overflow-wrap:anywhere]">{p.pessoa.id === eu.id ? "Você" : p.pessoa.nome}</span>
                        <span className="font-semibold">{reais(p.valor)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ) : null}
        </div>

        <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
        <Button type="submit" tamanho="grande" disabled={salvar.isPending}>
          {despesa ? "Salvar despesa" : "Lançar despesa"}
        </Button>
      </form>
      {despesa ? (
        <div className="mt-6 flex flex-col items-center">
          <Confirmar
            titulo="Apagar a despesa?"
            texto="Ela sai das contas de todo mundo."
            confirmar="Apagar"
            aoConfirmar={() => excluir.mutate(despesa.id, { onSuccess: irParaContas })}
            gatilho={
              <Button variant="texto" disabled={excluir.isPending}>
                Apagar despesa
              </Button>
            }
          />
          <Aviso>{excluir.isError ? mensagemErro(excluir.error) : null}</Aviso>
        </div>
      ) : null}
    </>
  );
}
