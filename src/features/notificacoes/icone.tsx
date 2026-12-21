import { CalendarDays, Car, ReceiptText, ShieldCheck, Sparkles, Sticker, Trophy, Undo2, Users, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

/** Despesa, Pix e cobrança ganham o ícone do dinheiro (azul piscina), igual ao app. */
const dinheiro = (tipo: string) => tipo === "despesa_nova" || tipo === "cobranca" || tipo.startsWith("pagamento_");
/** Desafios e votações ganham o troféu no amarelo. */
const desafio = (tipo: string) => tipo === "desafio_novo" || tipo === "votacao_encerrada" || tipo === "resultado_revelado" || tipo === "prova_na_frente";

/** O ícone de cada tipo de aviso, com a cor da área (dinheiro, desafios, galera, conta). */
export function IconeNotificacao({ tipo }: { tipo: string }) {
  const compra = tipo === "compra_concluida" || tipo === "passe_liberado";
  const reembolso = tipo.startsWith("reembolso_");
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-2xl",
        dinheiro(tipo) || compra || reembolso ? "bg-piscina-claro text-tinta-piscina" : tipo === "figurinha_ganha" ? "bg-sol text-grafite" : desafio(tipo) ? "bg-sol-claro text-grafite" : tipo === "papel_mudou" ? "bg-coral-claro text-tinta-coral" : "bg-lavanda text-grafite",
      )}
    >
      {dinheiro(tipo) ? (
        <Wallet className="size-5" />
      ) : tipo === "passe_liberado" ? (
        <Sparkles className="size-5" />
      ) : tipo === "compra_concluida" ? (
        <ReceiptText className="size-5" />
      ) : reembolso ? (
        <Undo2 className="size-5" />
      ) : tipo === "figurinha_ganha" ? (
        <Sticker className="size-5" />
      ) : desafio(tipo) ? (
        <Trophy className="size-5" />
      ) : tipo === "papel_mudou" ? (
        <ShieldCheck className="size-5" />
      ) : tipo === "roteiro_novo" ? (
        <CalendarDays className="size-5" />
      ) : tipo.startsWith("carro_") ? (
        <Car className="size-5" />
      ) : (
        <Users className="size-5" />
      )}
    </span>
  );
}
