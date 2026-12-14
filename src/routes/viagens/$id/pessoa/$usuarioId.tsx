import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Flag, Pencil, ShieldCheck, ShieldOff, UserX } from "lucide-react";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useBloquear, useDesbloquear, useMudarPapel, useRemoverMembro, useViagem } from "@/lib/consultas";
import { AVISO_BLOQUEIO } from "@/lib/esquemas";

/**
 * Alguém da viagem: denunciar, bloquear e, para quem organiza, tirar da viagem. Quem criou a viagem
 * também faz a pessoa organizador ou a devolve para a galera. Igual ao app.
 */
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
  const mudarPapel = useMudarPapel(id);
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
  const ehOrganizador = m.papel === "organizador";
  // Quem criou não sai pela mão de ninguém; outro organizador, só quem criou tira.
  const possoTirar = organizo && !m.principal && (!ehOrganizador || v.principal === true);
  const paraViagem = () => void navigate({ to: "/viagens/$id", params: { id }, replace: true });
  const erro = [bloquear, desbloquear, remover, mudarPapel].find((x) => x.isError)?.error;

  const tirarDaViagem = (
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
  );

  // Quem não tem conta (2.1): quem organiza edita o nome e o e-mail, junta a uma conta ou tira.
  if (m.fantasma)
    return (
      <Pagina>
        {voltar}
        <div className="mb-8 flex items-center gap-4">
          <Avatar nome={m.nome} tamanho={72} foto={m.foto} />
          <div className="min-w-0">
            <h1 className="font-display min-w-0 [overflow-wrap:anywhere] text-4xl leading-tight">{m.nome}</h1>
            <p className="text-texto-3">
              {organizo && m.email ? `Ainda sem conta no app. Quando entrar com ${m.email}, assume o lugar.` : "Ainda sem conta no app. Quem organiza cuida por essa pessoa."}
            </p>
          </div>
        </div>
        {organizo ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button asChild variant="contorno">
              <Link to="/viagens/$id/fantasma" params={{ id }} search={{ usuarioId: m.id }}>
                <Pencil aria-hidden /> Editar ou juntar a uma conta
              </Link>
            </Button>
            {tirarDaViagem}
          </div>
        ) : null}
        {remover.error ? <div className="mt-4"><Aviso>{mensagemErro(remover.error)}</Aviso></div> : null}
      </Pagina>
    );

  return (
    <Pagina>
      {voltar}
      <div className="mb-8 flex items-center gap-4">
        <Avatar nome={m.nome} tamanho={72} foto={m.foto} />
        <div className="min-w-0">
          <h1 className="font-display min-w-0 [overflow-wrap:anywhere] text-4xl leading-tight">{m.nome}</h1>
          <p className="text-texto-3">{m.principal ? "Criou e organiza a viagem" : ehOrganizador ? "Organiza a viagem" : `Vai para ${v.destino}`}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {v.principal && !m.principal ? (
          <Confirmar
            titulo={ehOrganizador ? `Tirar ${m.nome} da organização?` : `Fazer ${m.nome} organizador?`}
            texto={
              ehOrganizador
                ? "A pessoa continua na viagem, mas deixa de mexer no roteiro, na hospedagem, na locomoção, na lista de compras e nos desafios."
                : "A pessoa vai poder editar a viagem, convidar, mexer no roteiro, na hospedagem, na locomoção, na lista de compras e criar desafios. Só você escolhe quem organiza e exclui a viagem."
            }
            confirmar={ehOrganizador ? "Tirar" : "Fazer organizador"}
            aoConfirmar={() => mudarPapel.mutate({ usuarioId: m.id, papel: ehOrganizador ? "membro" : "organizador" })}
            gatilho={
              <Button variant="contorno" disabled={mudarPapel.isPending}>
                {ehOrganizador ? <ShieldOff aria-hidden /> : <ShieldCheck aria-hidden />}
                {ehOrganizador ? "Tirar da organização" : "Fazer organizador"}
              </Button>
            }
          />
        ) : null}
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
        {possoTirar ? tirarDaViagem : null}
      </div>
      {erro ? <div className="mt-4"><Aviso>{mensagemErro(erro)}</Aviso></div> : null}
      {m.bloqueado ? <p className="mt-6 text-texto-3">Você bloqueou essa pessoa. Ela continua nesta viagem porque não é você quem organiza.</p> : null}
    </Pagina>
  );
}
