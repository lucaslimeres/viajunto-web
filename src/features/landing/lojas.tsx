import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LOJAS } from "@/lib/conteudo";

/** App Store e Google Play, em coral (a ação principal da landing). */
export function BotoesLojas({ variant = "primario" }: { variant?: "primario" | "noite" }) {
  return (
    <>
      <Button asChild variant={variant}>
        <a href={LOJAS.apple} target="_blank" rel="noreferrer" aria-label="Baixar na App Store">
          <Smartphone aria-hidden /> App Store
        </a>
      </Button>
      <Button asChild variant={variant}>
        <a href={LOJAS.google} target="_blank" rel="noreferrer" aria-label="Baixar no Google Play">
          <Smartphone aria-hidden /> Google Play
        </a>
      </Button>
    </>
  );
}
