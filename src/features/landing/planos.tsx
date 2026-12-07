import { Check } from "lucide-react";
import { PLANOS, type Plano } from "@/lib/planos";
import { cn } from "@/lib/utils";
import { Secao } from "./secoes";

const ESTILO: Record<NonNullable<Plano["destaque"]> | "padrao", string> = {
  padrao: "border-borda bg-areia text-grafite",
  coral: "border-coral bg-coral text-tinta-coral",
  noite: "border-noite bg-noite text-areia",
};

export function Planos() {
  return (
    <Secao id="planos" titulo="Planos" subtitulo="Pague por viagem e divida entre o grupo, ou assine se você viaja muito." className="bg-white">
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PLANOS.map((p) => (
          <li key={p.id} className={cn("flex flex-col gap-3.5 rounded-[28px] border p-7", ESTILO[p.destaque ?? "padrao"])}>
            <span className="rotulo">{p.rotulo}</span>
            <h3 className="font-display text-[26px]">{p.nome}</h3>
            <p>
              <span className="font-display text-[40px]">{p.preco}</span>
              {p.periodo && <span className="ml-1.5 text-[15px]">{p.periodo}</span>}
            </p>
            <p className="text-[15px] leading-normal">{p.nota}</p>
            <ul className="flex flex-col gap-2 text-[15px]">
              {p.itens.map((item) => (
                <li key={item} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0" strokeWidth={2.6} aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className="text-sm text-texto-3">
        O Passe se compra dentro da viagem, no Pix ou no cartão, e qualquer pessoa do grupo pode pagar. Dá para lançar como despesa da viagem e dividir
        automaticamente entre a galera. A Assinatura é no cartão e dá para cancelar quando quiser.
      </p>
    </Secao>
  );
}
