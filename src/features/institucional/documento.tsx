import type { ReactNode } from "react";
import { Pagina } from "@/components/layout";
import { EMAIL_CONTATO } from "@/lib/conteudo";

/** Página de texto (privacidade, termos, suporte, exclusão de conta). */
export function Documento({ rotulo, titulo, intro, children }: { rotulo: string; titulo: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <Pagina>
      <p className="rotulo mb-3 text-link">{rotulo}</p>
      <h1 className="font-display mb-4 text-4xl sm:text-5xl">{titulo}</h1>
      {intro ? <div className="mb-10 text-lg text-texto-2">{intro}</div> : null}
      <div>{children}</div>
    </Pagina>
  );
}

export function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="font-display mb-3 text-2xl leading-tight">{titulo}</h2>
      <div className="flex flex-col gap-3 text-texto-2 [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-grafite [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">{children}</div>
    </section>
  );
}

export function LinkEmail({ assunto }: { assunto?: string }) {
  const href = `mailto:${EMAIL_CONTATO}${assunto ? `?subject=${encodeURIComponent(assunto)}` : ""}`;
  return (
    <a href={href} className="font-semibold text-link underline underline-offset-2 hover:text-link-hover">
      {EMAIL_CONTATO}
    </a>
  );
}
