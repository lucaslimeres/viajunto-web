import { createFileRoute, Link } from "@tanstack/react-router";
import { Documento, LinkEmail, Secao } from "@/features/institucional/documento";

export const Route = createFileRoute("/suporte")({
  component: Suporte,
});

function Suporte() {
  return (
    <Documento rotulo="Suporte" titulo="Como podemos ajudar?" intro={<p>Escreva para <LinkEmail assunto="Suporte" /> e a gente responde em até 2 dias úteis.</p>}>
      <Secao titulo="Não chegou o código de login">
        <ul>
          <li>Confira a caixa de spam e as abas "Promoções" ou "Atualizações".</li>
          <li>Veja se o e-mail foi digitado certo.</li>
          <li>O código vale por 10 minutos e só o último enviado funciona. Peça outro na tela do código.</li>
          <li>Para proteger a conta, dá para pedir até 5 códigos por hora.</li>
        </ul>
      </Secao>

      <Secao titulo="O convite não abre">
        <ul>
          <li>Com o app instalado, toque em <strong>Tenho um convite</strong> e cole o link ou digite o código de 8 letras e números.</li>
          <li>Se aparecer que o convite não vale mais, o organizador gerou um código novo. Peça o link atualizado.</li>
          <li>O número de pessoas depende do plano da viagem: até 8 no Gratuito, até 10 no Passe Viagem e sem limite no Passe Galera e na Assinatura. Se estiver cheia, fale com quem organiza.</li>
        </ul>
      </Secao>

      <Secao titulo="Mudar o nome ou sair de uma viagem">
        <ul>
          <li>O nome se muda no perfil, no topo da tela "Suas viagens".</li>
          <li>Para sair de uma viagem, abra a viagem e toque em <strong>Sair da viagem</strong>. O organizador também pode remover pessoas.</li>
        </ul>
      </Secao>

      <Secao titulo="Denunciar ou bloquear alguém">
        <ul>
          <li>
            Para denunciar uma pessoa ou bloquear alguém, abra a viagem e toque no nome da pessoa em <strong>Quem vai</strong>. Lá estão{" "}
            <strong>Denunciar</strong> e <strong>Bloquear</strong>.
          </li>
          <li>
            Para denunciar uma viagem, abra a viagem e toque em <strong>Denunciar viagem</strong>. Recebeu um convite estranho? Na tela do convite tem{" "}
            <strong>Denunciar convite</strong>.
          </li>
          <li>As pessoas bloqueadas ficam no seu perfil, em <strong>Pessoas bloqueadas</strong>, onde dá para desbloquear.</li>
          <li>
            A gente analisa toda denúncia em até 24 horas. Se for urgente ou se preferir, escreva para <LinkEmail assunto="Denúncia" />.
          </li>
        </ul>
      </Secao>

      <Secao titulo="Privacidade e conta">
        <ul>
          <li><Link to="/privacidade" className="font-semibold text-link underline underline-offset-2 hover:text-link-hover">Política de privacidade</Link></li>
          <li><Link to="/termos" className="font-semibold text-link underline underline-offset-2 hover:text-link-hover">Termos de uso</Link></li>
          <li><Link to="/excluir-conta" className="font-semibold text-link underline underline-offset-2 hover:text-link-hover">Excluir a sua conta</Link></li>
        </ul>
      </Secao>
    </Documento>
  );
}
