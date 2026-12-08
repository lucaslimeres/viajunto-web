import { createFileRoute, redirect } from "@tanstack/react-router";

/** Antes, cada viagem tinha a sua lista. Agora a lista é geral (decisão 33): o link antigo abre ela já filtrada. */
export const Route = createFileRoute("/viagens/$id/notificacoes")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/notificacoes", search: { viagem: params.id } });
  },
});
