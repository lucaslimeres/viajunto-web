import { Link, type LinkProps } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

/** Link "voltar" no topo das telas internas. */
export function Voltar({ rotulo = "Voltar", ...props }: LinkProps & { rotulo?: string }) {
  return (
    <Link {...props} className="mb-6 inline-flex min-h-11 items-center gap-2 font-semibold text-texto-2 hover:text-link">
      <ArrowLeft aria-hidden className="size-5" />
      {rotulo}
    </Link>
  );
}
