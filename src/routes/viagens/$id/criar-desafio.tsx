import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Campo } from "@/components/ui/app";
import { ErroOuPlano } from "@/features/viagens/planos";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Escolha, Marcar } from "@/features/viagens/escolha";
import { Voltar } from "@/features/viagens/voltar";
import { useCriarDesafio, useViagem } from "@/lib/consultas";
import { encerraEm, IDEIAS, MOMENTOS, OPCOES, PRAZOS, PROVAS, SO_SUGESTOES } from "@/lib/desafios";
import { errosDe, esquemaDesafio } from "@/lib/esquemas";
import type { AlvoVotacao, MomentoDesafio, ProvaDesafio, TipoDesafio } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/**
 * Criar votação ou desafio (1.6). No desafio, o grupo decide quem cumpriu. No Gratuito, o título
 * sai só das sugestões; o prazo é "Sem prazo" ou um dia e hora. Igual ao app.
 */
export const Route = createFileRoute("/viagens/$id/criar-desafio")({
  component: () => (
    <AreaLogada>
      <TelaCriarDesafio />
    </AreaLogada>
  ),
});

const ALVOS = [
  { valor: "pessoas", titulo: "Pessoas do grupo" },
  { valor: "opcoes", titulo: "Opções que eu escrever" },
] as const;

function TelaCriarDesafio() {
  const { id } = Route.useParams();
  const navegar = useNavigate();
  const criar = useCriarDesafio(id);
  const soSugestoes = useViagem(id).data?.plano?.plano === "gratuito";
  const [tipo, setTipo] = useState<TipoDesafio>("votacao");
  const [titulo, setTitulo] = useState("");
  const [alvo, setAlvo] = useState<AlvoVotacao>("pessoas");
  const [opcoes, setOpcoes] = useState(["", ""]);
  const [prova, setProva] = useState<ProvaDesafio>("foto");
  const [quando, setQuando] = useState<MomentoDesafio>("durante");
  const [prazo, setPrazo] = useState<"sem" | "data">("sem");
  const [diaPrazo, setDiaPrazo] = useState("");
  const [horaPrazo, setHoraPrazo] = useState("");
  const [valeFigurinha, setValeFigurinha] = useState(true);
  const [anonimo, setAnonimo] = useState(true);
  const [enviou, setEnviou] = useState(false);
  const votacao = tipo === "votacao";
  const validacao = esquemaDesafio.safeParse({ tipo, titulo, alvo, opcoes });
  const fim = encerraEm(prazo, diaPrazo, horaPrazo);
  const erros = enviou ? errosDe(validacao) : {};
  const naoSugerido = soSugestoes && titulo !== "" && !IDEIAS[tipo].includes(titulo);
  const erroTitulo = enviou && soSugestoes && (!titulo || naoSugerido) ? "Escolha uma das sugestões." : erros.titulo;
  const errosPrazo = enviou ? fim.erro : undefined;

  function trocarTipo(t: TipoDesafio) {
    setTipo(t);
    if (soSugestoes) setTitulo("");
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviou(true);
    if (!validacao.success || fim.erro || naoSugerido || (soSugestoes && !titulo)) return;
    const v = validacao.data;
    criar.mutate(
      { tipo, titulo: v.titulo, alvo: votacao ? alvo : "pessoas", opcoes: votacao && alvo === "opcoes" ? v.opcoes : [], quando, prova: votacao ? "grupo" : prova, valeFigurinha, anonimo: votacao ? anonimo : true, encerraEm: fim.encerraEm },
      { onSuccess: (d) => void navegar({ to: "/viagens/$id/desafios/$desafioId", params: { id, desafioId: d.id }, replace: true }) },
    );
  }

  return (
    <Pagina>
      <Voltar to="/viagens/$id/desafios" params={{ id }} rotulo="Cancelar" />
      <h1 className="font-display mb-6 text-4xl leading-tight">{votacao ? "Nova votação" : "Novo desafio"}</h1>
      <form onSubmit={enviar} noValidate className="flex max-w-xl flex-col gap-6">
        <div role="tablist" aria-label="Tipo" className="flex rounded-full bg-borda p-1.5">
          {(["votacao", "desafio"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tipo === t}
              onClick={() => trocarTipo(t)}
              className={cn("min-h-12 flex-1 rounded-full text-[17px] font-bold", tipo === t ? "bg-white" : "hover:bg-white/50")}
            >
              {t === "votacao" ? "Votação" : "Desafio"}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5">
          {soSugestoes ? (
            <>
              <p className="text-sm font-bold">{votacao ? "Pergunta" : "Desafio"}</p>
              <p className="text-sm text-texto-3">{SO_SUGESTOES}</p>
            </>
          ) : (
            <Campo
              rotulo={votacao ? "Pergunta" : "Desafio"}
              placeholder={votacao ? "Ex.: Quem foi o mais proativo?" : "Ex.: Primeiro a entrar no mar"}
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              maxLength={80}
              erro={erros.titulo}
            />
          )}
          <div className="flex flex-wrap gap-2">
            {IDEIAS[tipo].map((ideia) => {
              const escolhida = soSugestoes && titulo === ideia;
              return (
                <button
                  key={ideia}
                  type="button"
                  aria-label={`Usar a ideia: ${ideia}`}
                  aria-pressed={soSugestoes ? escolhida : undefined}
                  onClick={() => setTitulo(ideia)}
                  className={cn(
                    "min-h-11 rounded-full border-[1.5px] border-sol px-3.5 text-sm font-semibold text-tinta-sol",
                    escolhida ? "bg-sol" : "border-dashed bg-sol-claro hover:bg-sol/40",
                  )}
                >
                  {ideia}
                </button>
              );
            })}
          </div>
          {soSugestoes ? <Aviso>{erroTitulo}</Aviso> : null}
        </div>

        {votacao ? (
          <>
            <Escolha rotulo="Quem ou o que pode ser votado" opcoes={ALVOS} valor={alvo} aoMudar={setAlvo} />
            {alvo === "opcoes" ? (
              <div className="flex flex-col gap-2.5">
                {opcoes.map((o, i) => (
                  <div key={i} className="flex items-end gap-2">
                    <div className="flex-1">
                      <Campo rotulo={`Opção ${i + 1}`} placeholder={i === 0 ? "Praia do Bonete" : "Praia do Curral"} value={o} onChange={(e) => setOpcoes(opcoes.map((x, j) => (j === i ? e.target.value : x)))} maxLength={60} />
                    </div>
                    {opcoes.length > OPCOES.min ? (
                      <Button type="button" variant="contorno" tamanho="pequeno" aria-label={`Tirar a opção ${i + 1}`} onClick={() => setOpcoes(opcoes.filter((_, j) => j !== i))} className="h-[52px]">
                        <X aria-hidden />
                      </Button>
                    ) : null}
                  </div>
                ))}
                <Aviso>{erros.opcoes}</Aviso>
                {opcoes.length < OPCOES.max ? (
                  <Button type="button" variant="texto" className="self-start" onClick={() => setOpcoes([...opcoes, ""])}>
                    <Plus aria-hidden /> Opção
                  </Button>
                ) : null}
              </div>
            ) : null}
          </>
        ) : (
          <div className="flex flex-col gap-2">
            <Escolha rotulo="Como provar" opcoes={PROVAS} valor={prova} aoMudar={setProva} />
            <p className="text-sm text-texto-3">{PROVAS.find((p) => p.valor === prova)!.ajuda}</p>
          </div>
        )}

        <Escolha rotulo="Quando" opcoes={MOMENTOS} valor={quando} aoMudar={setQuando} />
        <div className="flex flex-col gap-3">
          <Escolha rotulo={!votacao && prova === "foto" ? "Prazo para mandar a prova" : "Prazo para votar"} opcoes={PRAZOS} valor={prazo} aoMudar={setPrazo} />
          {prazo === "data" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo rotulo="Dia do prazo" type="date" value={diaPrazo} onChange={(e) => setDiaPrazo(e.target.value)} erro={errosPrazo?.dia} />
              <Campo rotulo="Horário do prazo" type="time" value={horaPrazo} onChange={(e) => setHoraPrazo(e.target.value)} erro={errosPrazo?.hora} />
            </div>
          ) : (
            <p className="text-sm text-texto-3">Encerra quando todo mundo {!votacao && prova === "foto" ? "mandar a prova" : "votar"} ou quando quem organiza encerrar.</p>
          )}
        </div>

        <div className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-4">
          <Marcar rotulo="Vale figurinha" ajuda="Quem vencer ganha figurinha na premiação" valor={valeFigurinha} aoMudar={setValeFigurinha} />
          {votacao ? <Marcar rotulo="Votos anônimos" ajuda="Ninguém vê em quem cada um votou" valor={anonimo} aoMudar={setAnonimo} /> : null}
        </div>

        <ErroOuPlano erro={criar.isError ? criar.error : null} viagemId={id} />
        <Button type="submit" variant="grafite" tamanho="grande" disabled={criar.isPending}>
          {votacao ? "Abrir votação" : "Lançar desafio"}
        </Button>
      </form>
    </Pagina>
  );
}
