import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Flag, UserX } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useBloquear, useDesbloquear, useRemoverMembro, useViagem } from "@/lib/consultas";
import { AVISO_BLOQUEIO } from "@/lib/esquemas";

/** Alguém da viagem: denunciar, bloquear e, para quem organiza, tirar da viagem. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/pessoa/$usuarioId")({
  component: () => (
    <AreaLogada>
      <Pessoa />
    </AreaLogada>
  ),
});

function Pessoa() {
  const { id, usuarioId } = Route.useParams();
  const navigate = useNavigate();
  const viagem = useViagem(id);
  const remover = useRemoverMembro(id);
  const bloquear = useBloquear();
  const desbloquear = useDesbloquear();
  const voltar = <Voltar to="/viagens/$id" params={{ id }} rotulo="Voltar para a viagem" />;

  if (viagem.isError)
    return (
      <Pagina>
        {voltar}
        <Aviso>{mensagemErro(viagem.error)}</Aviso>
      </Pagina>
    );
  if (!viagem.data) return <Carregando />;
  const v = viagem.data;
  const m = v.membros.find((x) => x.id === usuarioId && !x.voce);
  if (!m)
    return (
      <Pagina>
        {voltar}
        <Aviso>Essa pessoa não está mais na viagem.</Aviso>
      </Pagina>
    );
  const organizo = v.papel === "organizador";
  const paraViagem = () => void navigate({ to: "/viagens/$id", params: { id }, replace: true });
  const erro = [bloquear, desbloquear, remover].find((x) => x.isError)?.error;

  return (
    <Pagina>
      {voltar}
      <div className="mb-8 flex items-center gap-4">
        <Avatar nome={m.nome} tamanho={72} />
        <div className="min-w-0">
          <h1 className="font-display truncate text-4xl leading-tight">{m.nome}</h1>
          <p className="text-texto-3">{m.papel === "organizador" ? "Organiza a viagem" : `Vai para ${v.destino}`}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button asChild variant="contorno">
          <Link to="/denunciar" search={{ alvo: "membro", viagemId: v.id, usuarioId: m.id, nome: m.nome }}>
            <Flag aria-hidden /> Denunciar
          </Link>
        </Button>
        {m.bloqueado ? (
          <Button variant="contorno" disabled={desbloquear.isPending} onClick={() => desbloquear.mutate(m.id)}>
            Desbloquear
          </Button>
        ) : (
          <Confirmar
            titulo={`Bloquear ${m.nome}?`}
            texto={AVISO_BLOQUEIO}
            confirmar="Bloquear"
            aoConfirmar={() => bloquear.mutate(m.id, { onSuccess: () => organizo && paraViagem() })}
            gatilho={
              <Button variant="perigo" disabled={bloquear.isPending}>
                <UserX aria-hidden /> Bloquear
              </Button>
            }
          />
        )}
        {organizo ? (
          <Confirmar
            titulo={`Tirar ${m.nome} da viagem?`}
            texto="A pessoa deixa de ver a viagem. Para voltar, precisa de um convite."
            confirmar="Tirar"
            aoConfirmar={() => remover.mutate(m.id, { onSuccess: paraViagem })}
            gatilho={
              <Button variant="texto" disabled={remover.isPending}>
                Tirar da viagem
              </Button>
            }
          />
        ) : null}
      </div>
      {erro ? <div className="mt-4"><Aviso>{mensagemErro(erro)}</Aviso></div> : null}
      {m.bloqueado ? <p className="mt-6 text-texto-3">Você bloqueou essa pessoa. Ela continua nesta viagem porque não é você quem organiza.</p> : null}
    </Pagina>
  );
}
