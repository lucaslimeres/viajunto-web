import { Check } from "lucide-react";
import { Avatar, Selo } from "@/components/ui/app";
import { votos } from "@/lib/desafios";
import type { Desafio, ResultadoOpcao } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** As opções para votar, sobre o amarelo. O seu voto fica marcado; dá para trocar enquanto está aberta. Igual ao app. */
export function OpcoesDeVoto({ desafio: d, votando, aoVotar }: { desafio: Desafio; votando: boolean; aoVotar: (opcaoId: string) => void }) {
  return (
    <fieldset disabled={votando} className="flex flex-col gap-2.5">
      <legend className="sr-only">{d.titulo}</legend>
      {d.opcoes.map((o) => {
        const meu = d.meuVoto === o.id;
        return (
          <label
            key={o.id}
            className={cn(
              "flex min-h-13 cursor-pointer items-center gap-3 rounded-2xl border-2 bg-white px-4 text-[17px] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-grafite",
              meu ? "border-grafite font-bold" : "border-transparent font-medium hover:border-borda-forte",
            )}
          >
            <input type="radio" name={`voto-${d.id}`} value={o.id} checked={meu} onChange={() => aoVotar(o.id)} className="sr-only" aria-label={`Votar em ${o.texto}`} />
            <span className="flex-1">{o.pessoa?.voce ? `${o.texto} (você)` : o.texto}</span>
            {meu ? (
              <span aria-hidden className="flex size-[26px] items-center justify-center rounded-full bg-noite text-areia">
                <Check className="size-4" strokeWidth={3} />
              </span>
            ) : null}
          </label>
        );
      })}
    </fieldset>
  );
}

/** A figurinha virada, com o "?", enquanto o resultado não é revelado. */
export function FigurinhaSecreta() {
  return (
    <div aria-label="Resultado escondido" role="img" className="flex h-[172px] w-[132px] -rotate-4 items-center justify-center rounded-[18px] border-[5px] border-sol bg-noite">
      <span aria-hidden className="font-display text-6xl text-sol">?</span>
    </div>
  );
}

/** Quem levou: iniciais, nome e "9 votos · 47%". */
export function Vencedor({ opcao: o, figurinha }: { opcao: ResultadoOpcao; figurinha: boolean }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl bg-sol p-5 text-tinta-sol">
      <Avatar nome={o.texto} tamanho={64} fundo="var(--color-areia)" />
      <div className="flex flex-col gap-0.5">
        <span className="text-xs font-bold tracking-wide">QUEM LEVOU</span>
        <span className="font-display text-3xl leading-tight text-grafite">{o.texto}</span>
        <span className="text-sm">
          {votos(o.votos)} · {o.porcentagem}%{figurinha ? " · ganhou a figurinha" : ""}
        </span>
      </div>
    </div>
  );
}

/** O ranking com as barras. A porcentagem e a posição vêm da API; a barra só desenha. */
export function Ranking({ desafio: d }: { desafio: Desafio }) {
  const opcoes = d.resultado?.opcoes ?? [];
  const maior = Math.max(1, ...opcoes.map((o) => o.votos));
  return (
    <ol className="flex flex-col gap-2">
      {opcoes.map((o) => (
        <li key={o.id} className={cn("relative flex min-h-13 items-center gap-2 overflow-hidden rounded-2xl bg-white px-4 py-2.5", o.vencedor ? "border-2 border-sol" : "border border-borda")}>
          <span aria-hidden className={cn("absolute inset-y-0 left-0", o.vencedor ? "bg-sol-claro" : "bg-borda")} style={{ width: `${Math.round((o.votos / maior) * 100)}%` }} />
          <span className="relative w-7 text-sm font-bold text-texto-3">{o.posicao}º</span>
          <span className="relative flex flex-1 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-2 font-semibold">
              {o.texto}
              {d.meuVoto === o.id ? <Selo tom="areia">SEU VOTO</Selo> : null}
            </span>
            {o.eleitores?.length ? <span className="text-[13px] text-texto-3">Votaram: {o.eleitores.map((p) => (p.voce ? "você" : p.nome)).join(", ")}</span> : null}
          </span>
          <span className="relative text-sm font-semibold text-texto-2">
            {votos(o.votos)} · {o.porcentagem}%
          </span>
        </li>
      ))}
    </ol>
  );
}

/** "Falta votar: Ana e Duda." / "1 pessoa não votou: Mari." */
export function QuemNaoVotou({ desafio: d }: { desafio: Desafio }) {
  if (!d.naoVotaram.length) return null;
  const nomes = d.naoVotaram.map((p) => (p.voce ? "você" : p.nome));
  const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : nomes[0];
  const n = d.naoVotaram.length;
  return <p className="text-sm text-texto-3">{d.status === "aberta" ? `Falta votar: ${lista}.` : `${n} ${n === 1 ? "pessoa não votou" : "pessoas não votaram"}: ${lista}.`}</p>;
}
