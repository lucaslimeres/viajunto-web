import { Beer, Car, House, Receipt, ShoppingCart, Utensils } from "lucide-react";
import type { CategoriaDespesa } from "@/lib/tipos";

const ICONES = { mercado: ShoppingCart, bebida: Beer, comida: Utensils, casa: House, transporte: Car, outro: Receipt } as const;

/** Ícone da categoria da despesa, igual ao app. */
export function IconeCategoria({ categoria }: { categoria: CategoriaDespesa }) {
  const Icone = ICONES[categoria] ?? Receipt;
  return (
    <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-piscina-claro text-tinta-piscina">
      <Icone className="size-5" />
    </span>
  );
}

/** Pílulas de escolha única (categoria, quem pagou, como dividir), como radio. */
export function Pilulas<T extends string>({ rotulo, opcoes, valor, aoMudar }: { rotulo: string; opcoes: readonly { valor: T; titulo: string }[]; valor: T | null; aoMudar: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-bold text-grafite">{rotulo}</legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => (
          <label
            key={o.valor}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-borda-forte bg-white px-4 font-semibold has-checked:border-grafite has-checked:bg-grafite has-checked:text-areia has-focus-visible:outline-3 has-focus-visible:outline-link"
          >
            <input type="radio" className="sr-only" name={rotulo} checked={o.valor === valor} onChange={() => aoMudar(o.valor)} />
            {o.titulo}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Caixa de marcar com o rótulo clicável. */
export function Marcar({ rotulo, valor, aoMudar }: { rotulo: string; valor: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
      <input type="checkbox" checked={valor} onChange={(e) => aoMudar(e.target.checked)} className="size-5 accent-grafite" />
      {rotulo}
    </label>
  );
}
