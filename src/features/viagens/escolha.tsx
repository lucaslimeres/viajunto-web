import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Pílulas de escolha única (dia, tipo). Igual ao app. */
export function Escolha<T extends string>({ rotulo, opcoes, valor, aoMudar }: { rotulo: string; opcoes: readonly { valor: T; titulo: string }[]; valor: T; aoMudar: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-bold text-grafite">{rotulo}</legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => {
          const marcado = o.valor === valor;
          return (
            <label
              key={o.valor}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-grafite",
                marcado ? "border-grafite bg-grafite text-areia" : "border-borda-forte bg-white hover:border-grafite",
              )}
            >
              <input type="radio" name={rotulo} value={o.valor} checked={marcado} onChange={() => aoMudar(o.valor)} className="sr-only" />
              {o.titulo}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Caixa de marcar com texto de apoio. */
export function Marcar({ rotulo, ajuda, valor, aoMudar }: { rotulo: string; ajuda?: string; valor: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 has-[:focus-visible]:[&>span:first-of-type]:ring-2 has-[:focus-visible]:[&>span:first-of-type]:ring-grafite">
      <input type="checkbox" checked={valor} onChange={(e) => aoMudar(e.target.checked)} className="sr-only" />
      <span aria-hidden className={cn("flex size-[26px] shrink-0 items-center justify-center rounded-lg border-2", valor ? "border-grafite bg-grafite text-areia" : "border-borda-forte bg-white")}>
        {valor ? <Check className="size-4" strokeWidth={3} /> : null}
      </span>
      <span>
        <span className="block font-semibold">{rotulo}</span>
        {ajuda ? <span className="block text-sm text-texto-3">{ajuda}</span> : null}
      </span>
    </label>
  );
}
