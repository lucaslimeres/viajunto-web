import { Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { useNotificacoes } from "@/lib/consultas";

/** O sino geral, no cabeçalho: quantas notificações faltam ler, de todas as viagens e da conta. */
export function Sino({ aoClicar }: { aoClicar?: () => void }) {
  const n = useNotificacoes().data?.naoLidas ?? 0;
  return (
    <Link
      to="/notificacoes"
      onClick={aoClicar}
      aria-label={n ? `Notificações: ${n} não lidas` : "Notificações"}
      className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-grafite hover:bg-coral-claro"
    >
      <Bell aria-hidden className="size-5" />
      {n ? (
        <span aria-hidden className="absolute -top-1 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-areia bg-coral px-1 text-[11px] font-bold text-tinta-coral">
          {n > 9 ? "9+" : n}
        </span>
      ) : null}
    </Link>
  );
}
