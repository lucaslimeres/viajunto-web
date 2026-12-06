import { createFileRoute } from "@tanstack/react-router";
import { Documento, LinkEmail, Secao } from "@/features/institucional/documento";

export const Route = createFileRoute("/excluir-conta")({
  component: ExcluirConta,
});

function ExcluirConta() {
  return (
    <Documento rotulo="Conta" titulo="Excluir a sua conta" intro={<p>Você pode excluir a sua conta do Viajunto a qualquer momento, pelo app ou por e-mail.</p>}>
      <Secao titulo="Pelo app (na hora)">
        <ol className="ml-5 flex list-decimal flex-col gap-2">
          <li>Abra o Viajunto e toque no seu perfil, no topo da tela "Suas viagens".</li>
          <li>Toque em <strong>Excluir minha conta</strong>.</li>
          <li>Confirme. A conta é apagada na hora.</li>
        </ol>
      </Secao>

      <Secao titulo="Por e-mail (sem o app)">
        <p>
          Escreva para <LinkEmail assunto="Excluir minha conta" /> a partir do e-mail da sua conta, com o assunto "Excluir minha conta". Para confirmar que é
          você, podemos pedir o código de 6 números que chega no seu e-mail. A exclusão é feita em até 15 dias, e avisamos quando terminar.
        </p>
      </Secao>

      <Secao titulo="O que é apagado">
        <ul>
          <li>O seu e-mail, o seu nome e todas as sessões abertas.</li>
          <li>A sua participação em todas as viagens: você sai da lista de pessoas.</li>
          <li>As fotos que você mandou para as galerias e as suas curtidas.</li>
          <li>Os códigos de login enviados para o seu e-mail.</li>
        </ul>
      </Secao>

      <Secao titulo="O que acontece com as viagens">
        <ul>
          <li>As viagens que você organizava passam para a pessoa que entrou primeiro, e continuam para o resto do grupo.</li>
          <li>Se você era a única pessoa na viagem, ela é apagada.</li>
          <li>Nada fica guardado depois da exclusão, além das cópias de segurança dos provedores, substituídas no ciclo normal deles.</li>
        </ul>
        <p>A exclusão não pode ser desfeita. Se quiser voltar, é só criar uma conta nova com o mesmo e-mail.</p>
      </Secao>
    </Documento>
  );
}
