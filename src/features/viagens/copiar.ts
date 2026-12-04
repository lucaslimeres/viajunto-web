import { useState } from "react";

/** Copia um texto e lembra qual foi por 2 segundos ("Copiado!"). */
export function useCopiar() {
  const [copiado, setCopiado] = useState<string | null>(null);
  async function copiar(chave: string, texto: string) {
    await navigator.clipboard.writeText(texto);
    setCopiado(chave);
    setTimeout(() => setCopiado((c) => (c === chave ? null : c)), 2000);
  }
  return { copiado, copiar };
}
