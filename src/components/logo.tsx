import { cn } from "@/lib/utils";

/** Arquivos copiados de marca/logo/svg no repo viajunto-contexto (identidade 2.2, a andorinha). */
type VersaoLogo = "cor" | "negativo";
type VersaoSimbolo = "cor" | "negativo" | "branco";

/**
 * Versão dos arquivos do logo. Os SVGs mantêm o nome, então o navegador (e o do WhatsApp,
 * que guarda por bastante tempo) pode mostrar a cópia antiga. Ao trocar o logo em
 * `public/marca/`, suba este número para forçar o download do novo.
 */
const VERSAO_ARQUIVOS = 3;

/** Logo horizontal: a andorinha + "Viajunto". `negativo` é para fundo escuro. */
export function Logo({ versao = "cor", className }: { versao?: VersaoLogo; className?: string }) {
  return <img src={`/marca/horizontal-${versao}.svg?v=${VERSAO_ARQUIVOS}`} alt="Viajunto" width={145} height={36} className={cn("h-9 w-auto", className)} />;
}

/** Só o símbolo (a andorinha), decorativo. */
export function Simbolo({ versao = "cor", className }: { versao?: VersaoSimbolo; className?: string }) {
  return <img src={`/marca/simbolo-${versao}.svg?v=${VERSAO_ARQUIVOS}`} alt="" aria-hidden width={47} height={40} className={cn("h-10 w-auto", className)} />;
}
