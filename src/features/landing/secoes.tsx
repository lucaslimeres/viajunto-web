import type { ReactNode } from "react";
import { DESTAQUES_EM_BREVE, PASSOS, RECURSOS, type Recurso } from "@/lib/conteudo";
import { cn } from "@/lib/utils";

export function Secao({ id, titulo, subtitulo, children, className }: { id?: string; titulo: string; subtitulo?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-titulo` : undefined} className={cn("scroll-mt-4", className)}>
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-20 sm:px-6 md:py-24">
        <div className="flex flex-col gap-3">
          <h2 id={id ? `${id}-titulo` : undefined} className="font-display text-4xl sm:text-[44px]">
            {titulo}
          </h2>
          {subtitulo && <p className="text-lg text-texto-2">{subtitulo}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

/** "Em breve": o recurso aparece na landing, mas ainda não está no app. */
function SeloEmBreve({ children, tom = "claro" }: { children: string; tom?: "claro" | "sol" | "noite" }) {
  const cores = { claro: "border-borda-forte bg-areia text-texto-2", sol: "border-[#5C4400]/30 bg-sol-claro text-[#5C4400]", noite: "border-lavanda/40 bg-transparent text-lavanda" }[tom];
  return <span className={cn("inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-bold whitespace-nowrap", cores)}>{children}</span>;
}

export function Dor() {
  return (
    <section className="bg-noite text-areia">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-14 sm:px-6 md:grid-cols-2">
        <h2 className="font-display text-3xl leading-[1.1] sm:text-4xl">Chega de organizar a viagem em cinco apps diferentes.</h2>
        <p className="text-lg leading-relaxed text-lavanda">
          Grupo no WhatsApp, planilha de contas, app de divisão, álbum compartilhado, enquete perdida no histórico. No Viajunto,
          tudo fica junto, e todo mundo vê a mesma coisa.
        </p>
      </div>
    </section>
  );
}

const FUNDO_ICONE: Record<Recurso["cor"], string> = { coral: "bg-coral-claro", piscina: "bg-piscina-claro", sol: "bg-sol-claro" };

export function Recursos() {
  return (
    <Secao id="recursos" titulo="Tudo que a viagem precisa">
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {RECURSOS.map(({ titulo, texto, icone: Icone, cor, emBreve }) => (
          <li key={titulo} className="flex flex-col gap-3 rounded-3xl border border-borda bg-white p-7">
            <div className="flex items-start justify-between gap-3">
              <span className={cn("flex size-12 items-center justify-center rounded-[14px]", FUNDO_ICONE[cor])}>
                <Icone className="size-6" strokeWidth={2.2} aria-hidden />
              </span>
              {emBreve ? <SeloEmBreve>{emBreve.texto}</SeloEmBreve> : null}
            </div>
            <h3 className="font-display text-[22px]">{titulo}</h3>
            <p className="leading-relaxed text-texto-2">{texto}</p>
          </li>
        ))}
      </ul>
    </Secao>
  );
}

export function ComoFunciona() {
  return (
    <Secao id="como-funciona" titulo="Como funciona" className="bg-white">
      <ol className="grid gap-8 md:grid-cols-3">
        {PASSOS.map((p) => (
          <li key={p.numero} className="flex flex-col gap-3">
            <span className={cn("font-display text-[56px]", p.cor)} aria-hidden>
              {p.numero}
            </span>
            <h3 className="text-[21px] font-bold">{p.titulo}</h3>
            <p className="leading-relaxed text-texto-2">{p.texto}</p>
          </li>
        ))}
      </ol>
    </Secao>
  );
}

export function Destaques() {
  return (
    <section className="mx-auto grid max-w-6xl gap-6 px-4 py-20 sm:px-6 md:grid-cols-2 md:py-24">
      <div className="flex flex-col gap-4 rounded-[32px] bg-sol p-8 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rotulo text-[#5C4400]">Desafios e votações</span>
          <SeloEmBreve tom="sol">{DESTAQUES_EM_BREVE.desafios.texto}</SeloEmBreve>
        </div>
        <h2 className="font-display text-3xl leading-[1.05] sm:text-[38px]">O grupo cria. O grupo vota. Todo mundo ganha uma figurinha.</h2>
        <p className="text-[17px] leading-relaxed text-tinta-sol">
          Mais proativo, melhor momento, quem dormiu primeiro. No fim da viagem, cada prêmio vira um card pronto para os stories.
        </p>
      </div>
      <div className="flex flex-col gap-4 rounded-[32px] bg-noite p-8 text-areia sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rotulo text-[#FFB8A6]">Vídeo com IA</span>
          <SeloEmBreve tom="noite">{DESTAQUES_EM_BREVE.video.texto}</SeloEmBreve>
        </div>
        <h2 className="font-display text-3xl leading-[1.05] sm:text-[38px]">As fotos de todo mundo viram um vídeo só.</h2>
        <p className="text-[17px] leading-relaxed text-lavanda">
          A IA escolhe os melhores momentos da galeria do grupo e monta um vídeo vertical, com música, pronto para o Reels e o
          TikTok.
        </p>
      </div>
    </section>
  );
}
