import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { Simbolo } from "@/components/logo";
import { DUVIDAS, FUNCOES, PASSOS, RECURSOS, type CorModulo, type Recurso } from "@/lib/conteudo";
import { cn } from "@/lib/utils";

export function Secao({ id, titulo, subtitulo, children, className }: { id?: string; titulo: string; subtitulo?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-titulo` : undefined} className={cn("scroll-mt-4", className)}>
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-16 sm:px-6 md:py-20">
        <div className="flex flex-col gap-3">
          <h2 id={id ? `${id}-titulo` : undefined} className="font-display text-4xl sm:text-[44px]">
            {titulo}
          </h2>
          {subtitulo && <p className="max-w-2xl text-lg text-texto-2">{subtitulo}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

/** Ícone de traço sobre o quadradinho na cor clara do módulo. */
const ICONE_MODULO: Record<CorModulo, string> = {
  coral: "bg-coral-claro text-link",
  piscina: "bg-piscina-claro text-tinta-piscina",
  sol: "bg-sol-claro text-tinta-sol",
};
const ICONE_SOLTO: Record<CorModulo, string> = { coral: "text-coral", piscina: "text-piscina", sol: "text-[#D9A200]" };

/** "Em breve": o recurso aparece na landing, mas ainda não está no app. */
function SeloEmBreve({ children }: { children: string }) {
  return <span className="inline-flex shrink-0 items-center rounded-full border border-borda-forte bg-areia px-3 py-1 text-xs font-bold whitespace-nowrap text-texto-2">{children}</span>;
}

/** A fileira logo abaixo do topo, com o que a galera tem no app. */
export function Recursos() {
  return (
    <section id="recursos" aria-labelledby="recursos-titulo" className="scroll-mt-4">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pt-14 pb-6 sm:px-6">
        <h2 id="recursos-titulo" className="text-center font-titulo text-2xl font-bold tracking-[-0.02em] sm:text-[28px]">
          Tudo que a galera precisa para viajar junto de verdade
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {RECURSOS.map(({ titulo, texto, icone: Icone, cor, emBreve }) => (
            <li key={titulo} className="flex flex-col items-center gap-3 rounded-3xl border border-borda bg-white px-3 py-6 text-center" title={texto}>
              <Icone className={cn("size-7", ICONE_SOLTO[cor])} strokeWidth={2.2} aria-hidden />
              <h3 className="text-[15px] font-bold">{titulo}</h3>
              {emBreve ? <SeloEmBreve>{emBreve.texto}</SeloEmBreve> : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const NUMERO: Record<CorModulo, string> = { coral: "bg-coral text-tinta-coral", piscina: "bg-piscina text-tinta-piscina", sol: "bg-sol text-tinta-sol" };

export function ComoFunciona() {
  return (
    <Secao id="como-funciona" titulo="Como funciona" subtitulo="O grupo combina, o Viajunto organiza, e todo mundo aproveita mais.">
      <ol className="grid gap-5 md:grid-cols-3">
        {PASSOS.map((p) => (
          <li key={p.numero} className="relative flex flex-col gap-3 rounded-[28px] border border-borda bg-white p-7">
            <span className={cn("flex size-12 items-center justify-center rounded-full font-display text-2xl", NUMERO[p.cor])} aria-hidden>
              {p.numero}
            </span>
            <h3 className="font-titulo text-[22px] font-bold tracking-[-0.02em]">{p.titulo}</h3>
            <p className="leading-relaxed text-texto-2">{p.texto}</p>
          </li>
        ))}
      </ol>
    </Secao>
  );
}

/** Funções: cartões grandes, cada um com o ícone na cor do módulo, e o fechamento noite. */
export function Funcoes() {
  return (
    <Secao id="funcoes" titulo="Funções" subtitulo="Tudo que a viagem do grupo precisa, do primeiro combinado à última foto.">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FUNCOES.map((f) => (
          <CartaoFuncao key={f.titulo} recurso={f} />
        ))}
        <li className="relative flex min-h-48 flex-col justify-start gap-2 overflow-hidden rounded-[28px] bg-noite p-7 text-areia">
          <p className="font-titulo text-2xl leading-tight font-bold tracking-[-0.02em]">Porque viajar junto é sempre melhor.</p>
          <p className="text-sm text-lavanda">Menos planilha. Mais história.</p>
          <Simbolo versao="negativo" className="absolute -right-8 -bottom-8 h-auto w-48" />
        </li>
      </ul>
    </Secao>
  );
}

function CartaoFuncao({ recurso: { titulo, texto, icone: Icone, cor, emBreve } }: { recurso: Recurso }) {
  return (
    <li className="flex flex-col gap-3 rounded-[28px] border border-borda bg-white p-6 sm:min-h-56 sm:gap-4 sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <span className={cn("flex size-14 shrink-0 items-center justify-center rounded-2xl", ICONE_MODULO[cor])}>
          <Icone className="size-7" strokeWidth={2.2} aria-hidden />
        </span>
        {emBreve ? <SeloEmBreve>{emBreve.texto}</SeloEmBreve> : null}
      </div>
      <h3 className="font-titulo text-xl leading-tight font-bold tracking-[-0.02em]">{titulo}</h3>
      <p className="leading-relaxed text-texto-2">{texto}</p>
    </li>
  );
}

/** Perguntas comuns, abrindo uma de cada vez pelo próprio navegador (`<details>`). */
export function Duvidas() {
  return (
    <Secao id="duvidas" titulo="Dúvidas" subtitulo="O que a galera mais pergunta antes de organizar a primeira viagem.">
      <ul className="flex flex-col gap-3">
        {DUVIDAS.map((d) => (
          <li key={d.pergunta}>
            <details className="group rounded-3xl border border-borda bg-white">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 font-bold [&::-webkit-details-marker]:hidden">
                {d.pergunta}
                <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" strokeWidth={2.4} aria-hidden />
              </summary>
              <p className="px-6 pb-5 leading-relaxed text-texto-2">{d.resposta}</p>
            </details>
          </li>
        ))}
      </ul>
    </Secao>
  );
}
