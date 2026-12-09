import { createFileRoute, Link } from "@tanstack/react-router";
import { Documento, LinkEmail, Secao } from "@/features/institucional/documento";
import { VIGENCIA_DOCUMENTOS } from "@/lib/conteudo";

export const Route = createFileRoute("/termos")({
  component: Termos,
});

function Termos() {
  return (
    <Documento
      rotulo="Termos"
      titulo="Termos de uso"
      intro={
        <>
          <p className="mb-3">As regras do jogo para usar o Viajunto. Ao criar a sua conta, você concorda com estes termos e com a <Link to="/privacidade" className="font-semibold text-link underline underline-offset-2 hover:text-link-hover">política de privacidade</Link>.</p>
          <p className="text-base text-texto-3">Valem a partir de {VIGENCIA_DOCUMENTOS}.</p>
        </>
      }
    >
      <Secao titulo="O serviço">
        <p>
          O Viajunto é um app da <strong>UBEN Technology</strong> para organizar viagens em grupo: você cria a viagem, convida as pessoas e todo mundo
          acompanha no mesmo lugar. Novas funções chegam por atualizações do app.
        </p>
        <p>O uso do app é gratuito. Se um dia houver plano pago, o preço e as condições aparecem antes de qualquer cobrança, e nada é cobrado sem você aceitar.</p>
      </Secao>

      <Secao titulo="Sua conta">
        <ul>
          <li>Você precisa ter 18 anos ou mais.</li>
          <li>Use um e-mail que seja seu: é por ele que você entra. Não compartilhe o código de login com ninguém.</li>
          <li>O nome ou apelido aparece para quem está nas mesmas viagens que você. Escolha um que você não se importe de mostrar.</li>
          <li>Você pode excluir a conta quando quiser, pelo app ou <Link to="/excluir-conta" className="font-semibold text-link underline underline-offset-2 hover:text-link-hover">por esta página</Link>.</li>
        </ul>
      </Secao>

      <Secao titulo="Viagens e convites">
        <ul>
          <li>
            Quem cria a viagem é o organizador principal: pode editar, excluir, remover pessoas, gerar um código de convite novo e
            escolher outras pessoas para organizar junto. Quem organiza cuida do roteiro, da hospedagem, da locomoção, da lista
            de compras e dos desafios; despesas e fotos, todo mundo pode lançar.
          </li>
          <li>Qualquer pessoa com o link ou o código pode ver a prévia da viagem e entrar. Compartilhe só com quem você quer chamar.</li>
          <li>O número de pessoas de cada viagem depende do plano dela (veja os planos).</li>
          <li>
            Quem organiza também preenche as informações da viagem (endereço, Wi-Fi, regras e contatos) e monta o roteiro. Todos da viagem veem esse
            conteúdo.
          </li>
          <li>Você é responsável pelo que escreve nas viagens (nome, destino, informações e roteiro) e garante que não viola direitos de ninguém.</li>
          <li>Só coloque o telefone de outra pessoa nos contatos da viagem (como o caseiro) se ela concordar.</li>
        </ul>
      </Secao>

      <Secao titulo="O que não pode">
        <ul>
          <li>Usar o Viajunto para algo ilegal, para assediar ou enganar pessoas, ou para mandar spam.</li>
          <li>Tentar acessar contas ou viagens de outras pessoas, sobrecarregar o serviço ou copiar o app.</li>
          <li>Escrever conteúdo ofensivo, discriminatório ou que viole direitos de terceiros.</li>
        </ul>
        <p>O Viajunto tem tolerância zero com conteúdo ofensivo e com quem abusa de outras pessoas. Se isso acontecer, removemos o conteúdo e suspendemos ou excluímos a conta.</p>
      </Secao>

      <Secao titulo="Denúncias e bloqueio">
        <ul>
          <li>
            Dá para <strong>denunciar</strong> uma viagem (na tela da viagem ou no convite) e qualquer pessoa da viagem (tocando no nome dela). Também vale
            escrever para <LinkEmail assunto="Denúncia" />.
          </li>
          <li>
            Dá para <strong>bloquear</strong> alguém. A pessoa não fica sabendo, sai das viagens que você organiza e não entra mais nelas pelo convite; nas
            outras viagens, o nome dela fica escondido para você. Você desbloqueia quando quiser, no perfil.
          </li>
          <li>
            Analisamos toda denúncia em até 24 horas. Quando o conteúdo viola estes termos, ele é removido e a conta de quem o publicou pode ser suspensa ou
            excluída. Quem denuncia não é identificado para quem foi denunciado.
          </li>
        </ul>
      </Secao>

      <Secao titulo="Planos e pagamento">
        <ul>
          <li>
            O plano <strong>Gratuito</strong> tem limites (pessoas, desafios, fotos e notas por viagem). Os <strong>Passes</strong> liberam mais em uma viagem,
            para todo mundo dela, e são pagos uma vez só, no Pix ou no cartão. A <strong>Assinatura</strong>, mensal ou anual, é no cartão e libera o Passe
            Galera em todas as viagens que você organiza.
          </li>
          <li>
            A Assinatura renova sozinha no fim de cada período. Dá para cancelar a qualquer hora em "Planos e pagamento"; ela não renova mais e o que já foi
            pago vale até o fim do período.
          </li>
          <li>
            Os pagamentos são processados pela Pagar.me. Pelo Código de Defesa do Consumidor, você pode desistir da compra em até 7 dias: peça o
            cancelamento em "Planos e pagamento", "Minhas compras" (ou escreva para <LinkEmail assunto="Reembolso" />) e devolvemos 100% do valor. Com o
            reembolso, a viagem volta para o plano que tinha antes. Compras feitas pela App Store ou pelo Google Play se reembolsam na própria loja.
          </li>
        </ul>
      </Secao>

      <Secao titulo="O que o Viajunto não faz">
        <p>
          O Viajunto organiza a viagem, mas não vende passagens, hospedagem nem passeios, e não responde pelo que é combinado entre as pessoas do grupo ou
          com terceiros. Fazemos o possível para o app estar sempre no ar, mas ele pode ficar fora em manutenções ou falhas.
        </p>
      </Secao>

      <Secao titulo="Propriedade">
        <p>A marca, o app e o site são da UBEN Technology. O que você escreve nas viagens continua seu; você nos permite guardar e mostrar esse conteúdo para as pessoas da viagem, só para o app funcionar.</p>
      </Secao>

      <Secao titulo="Mudanças e contato">
        <p>
          Estes termos podem mudar com novas funções. Mudanças importantes são avisadas no app antes de valer. Valem as leis do Brasil. Dúvidas: <LinkEmail assunto="Termos de uso" />.
        </p>
      </Secao>
    </Documento>
  );
}
