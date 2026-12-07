import { createFileRoute, Link } from "@tanstack/react-router";
import { Documento, LinkEmail, Secao } from "@/features/institucional/documento";
import { VIGENCIA_DOCUMENTOS } from "@/lib/conteudo";

export const Route = createFileRoute("/privacidade")({
  component: Privacidade,
});

function Privacidade() {
  return (
    <Documento
      rotulo="Privacidade"
      titulo="Política de privacidade"
      intro={
        <>
          <p className="mb-3">
            O Viajunto guarda o mínimo para a viagem do grupo funcionar, e nada de anúncio ou rastreamento. Aqui está tudo o que coletamos, por quê e como
            você controla os seus dados, de acordo com a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).
          </p>
          <p className="text-base text-texto-3">Vale a partir de {VIGENCIA_DOCUMENTOS}.</p>
        </>
      }
    >
      <Secao titulo="Quem cuida dos seus dados">
        <p>
          O Viajunto é um produto da <strong>UBEN Technology</strong>, a controladora dos dados. Para qualquer assunto de privacidade, inclusive falar com o
          encarregado (DPO), escreva para <LinkEmail assunto="Privacidade" />.
        </p>
      </Secao>

      <Secao titulo="O que coletamos">
        <p>
          <strong>No app:</strong>
        </p>
        <ul>
          <li>
            <strong>E-mail</strong>, para você entrar. A gente manda um código de 6 números a cada login; não existe senha.
          </li>
          <li>
            <strong>Nome ou apelido</strong>, que você escolhe e pode mudar quando quiser.
          </li>
          <li>
            <strong>As viagens</strong> que você cria ou em que entra: nome, destino, datas, quem participa, quem organiza e quando cada pessoa entrou. Também o
            que quem organiza escreve nas informações da viagem (endereço, check-in e check-out, Wi-Fi, regras e contatos, como o telefone do caseiro) e no
            roteiro, e os programas em que você marcou "Eu vou".
          </li>
          <li>
            <strong>Contas da viagem</strong>: as despesas lançadas (valor, descrição, categoria, quem pagou e como foi dividida), os grupos de consumo (como
            "Quem bebe") e os avisos de Pix do acerto ("Já paguei", confirmado ou não recebido). O Viajunto não movimenta dinheiro: o Pix é feito no app do
            seu banco.
          </li>
          <li>
            <strong>Carros e compras</strong>: os carros oferecidos (nome, lugares, se é alugado e de onde sai), em qual carro você vai e se dirige, se vai de
            ônibus, avião ou por conta (com "já comprei a passagem" e o detalhe que você escrever) e os itens da lista de compras, com quem fica com cada um e
            quem comprou.
          </li>
          <li>
            <strong>Nota fiscal</strong>: quando você lê o QR Code de um cupom (NFC-e), guardamos na viagem a chave de acesso, o nome e o CNPJ da loja, a data,
            os itens com quantidade e preço e o total pago, e quem leu. Não guardamos o CPF nem o nome de quem comprou, mesmo que estejam na nota. A câmera só
            serve para ler o QR Code: a imagem não é gravada nem enviada.
          </li>
          <li>
            <strong>Desafios e votações</strong>: as votações e os desafios que você cria (pergunta, opções, quando acontece, prazo e se os votos são
            anônimos) e o seu voto. Guardamos em quem você votou para contar o resultado, mas, numa votação anônima, isso nunca aparece para ninguém.
          </li>
          <li>
            <strong>Galeria e fotos</strong>: as fotos que você manda para a galeria da viagem ou como prova de um desafio, com a legenda, o tamanho, a hora em
            que foi tirada (lida da própria foto) e as curtidas. Antes de enviar, o app e o site fazem uma cópia menor da foto, sem a localização e sem os
            outros dados do arquivo. A câmera e as fotos do celular só são abertas quando você toca para enviar, e só a foto que você escolhe sai do aparelho.
          </li>
          <li>
            <strong>Chave Pix</strong>, se você cadastrar, para quem te deve pagar no acerto.
          </li>
          <li>
            <strong>Dados técnicos de acesso</strong>: a sessão do seu celular e os códigos de login (os dois guardados só em formato cifrado), com data e
            número de tentativas, para proteger a sua conta.
          </li>
          <li>
            <strong>Notificações</strong>: se você permitir as notificações no celular, guardamos o código de envio do aparelho (um token do serviço de
            notificações, ligado à sua sessão) e se você quer receber os avisos. Também guardamos as notificações da sua lista, como "Beto entrou na viagem",
            e quais você já leu.
          </li>
          <li>
            <strong>Denúncias e bloqueios</strong>: quando você denuncia, guardamos quem denunciou, o motivo, o detalhe que você escreveu e uma cópia do que foi
            denunciado (nome da viagem e destino, ou o nome da pessoa). Quando você bloqueia alguém, guardamos quem você bloqueou.
          </li>
        </ul>
        <p>
          <strong>No site:</strong> se você usar o formulário "Fale com a gente", o nome, o e-mail, o assunto e a mensagem. Eles chegam para a equipe por
          e-mail, só para responder, e não ficam guardados no Viajunto.
        </p>
        <p>
          <strong>Pagamento (Passes e Assinatura):</strong> guardamos o que foi comprado, o valor, a forma (Pix ou cartão), a situação e, do cartão, só a
          bandeira, os 4 últimos números e a validade. O número completo e o código de segurança vão do seu aparelho direto para a Pagar.me e nunca chegam
          no Viajunto. Seu CPF e celular, pedidos para pagar, também vão só para a Pagar.me: guardamos apenas o código do seu cadastro lá.
        </p>
        <p>
          <strong>O que não coletamos:</strong> localização, contatos, fotos que você não escolheu enviar, número de cartão ou dados de conta bancária, identificador de publicidade. Não usamos ferramentas
          de anúncio nem de rastreamento.
        </p>
      </Secao>

      <Secao titulo="Para que usamos">
        <ul>
          <li>
            <strong>Criar e manter a sua conta e as suas viagens</strong> (execução de contrato, art. 7º, V da LGPD).
          </li>
          <li>
            <strong>Mandar o código de login</strong> e mensagens sobre a conta (execução de contrato).
          </li>
          <li>
            <strong>Avisar o que acontece nas suas viagens</strong>, como quem entrou pelo convite (execução de contrato). No celular, só com a sua permissão;
            você desliga no perfil do app ou nos ajustes do celular.
          </li>
          <li>
            <strong>Proteger o serviço</strong>: limitar tentativas de código e evitar abuso (legítimo interesse, art. 7º, IX).
          </li>
          <li>
            <strong>Responder quem escreve</strong> pelo formulário de contato do site (legítimo interesse, art. 7º, IX).
          </li>
        </ul>
        <p>Não vendemos nem alugamos dados, e não usamos os seus dados para publicidade.</p>
      </Secao>

      <Secao titulo="Quem vê o quê">
        <ul>
          <li>
            As pessoas da mesma viagem veem o seu nome, o seu papel (organizador ou membro), as informações da viagem (inclusive o endereço e a senha do
            Wi-Fi), o roteiro e quantas pessoas marcaram "Eu vou" em cada programa. Nas contas, veem as despesas, os saldos e quem já pagou o acerto. Nos carros e nas compras, veem quem vai em qual carro, quem vai de outro jeito e a lista de compras. As notas fiscais lidas na viagem aparecem para todo mundo dela, com os itens e o total. Nas votações, veem quem criou, quem já votou e quem não votou e, depois que alguém revela, o resultado; em quem cada um votou só aparece quando quem criou desligou os votos anônimos. Na galeria, veem as fotos, quem enviou, a legenda e as curtidas. As fotos ficam guardadas de forma privada e só abrem por links temporários, para quem está na viagem.
          </li>
          <li>A sua chave Pix só aparece para quem te deve no acerto da viagem, e só enquanto deve.</li>
          <li>
            Quem recebe o link ou o código de convite vê o nome, o destino e as datas da viagem, o nome de quem organiza e quantas pessoas já entraram. O
            organizador pode gerar um código novo a qualquer hora, e o antigo deixa de valer.
          </li>
          <li>O seu e-mail não aparece para ninguém.</li>
          <li>
            Ninguém fica sabendo que você denunciou ou bloqueou. As denúncias são vistas só pela equipe do Viajunto, para analisar e tomar uma providência.
          </li>
        </ul>
      </Secao>

      <Secao titulo="Com quem compartilhamos">
        <p>Só com empresas que prestam serviço para o Viajunto funcionar, e apenas com o necessário:</p>
        <ul>
          <li>
            <strong>Railway</strong>: servidores da API e do banco de dados, e o armazenamento das fotos da galeria, em um espaço privado.
          </li>
          <li>
            <strong>Resend</strong>: envio do e-mail com o código de login, do aviso de denúncia e das mensagens do formulário de contato para a nossa equipe.
          </li>
          <li>
            <strong>Secretaria da Fazenda do estado (Sefaz) e Infosimples</strong>: para buscar os itens da nota fiscal. No app, o celular abre primeiro a
            página pública da nota na Sefaz e manda essa página para o Viajunto ler. Se não der, e no site, a busca é feita pela Infosimples, que recebe só a
            chave de acesso ou o link do QR Code da nota.
          </li>
          <li>
            <strong>Pagar.me</strong>: processa os pagamentos dos Passes e da Assinatura (Pix e cartão de crédito). Recebe seu nome, e-mail, CPF, celular e os
            dados do cartão, que ficam guardados lá com segurança, seguindo as regras do setor de cartões (PCI DSS).
          </li>
          <li>
            <strong>Vercel</strong>: hospedagem do site.
          </li>
          <li>
            <strong>Expo, Apple e Google</strong>: entrega das notificações no celular. Eles recebem o código de envio do aparelho e o texto do aviso.
          </li>
          <li>
            <strong>Apple e Google</strong>: distribuição do app pelas lojas, com as próprias políticas de privacidade.
          </li>
        </ul>
        <p>
          Esses serviços podem guardar dados fora do Brasil, inclusive nos Estados Unidos. A transferência segue o art. 33 da LGPD, com contratos que exigem
          proteção equivalente. Também podemos informar dados a autoridades quando a lei obrigar.
        </p>
      </Secao>

      <Secao titulo="Por quanto tempo guardamos">
        <ul>
          <li>Os dados da conta e das viagens ficam enquanto a conta existir.</li>
          <li>
            As fotos ficam na galeria até quem enviou ou quem organiza a viagem apagar. Se você sai de uma viagem, as suas fotos continuam na galeria dela.
            Quando uma foto é apagada, o arquivo sai do armazenamento em até uma hora.
          </li>
          <li>O código de login vale 10 minutos e não pode ser usado de novo.</li>
          <li>As mensagens do formulário de contato ficam só na caixa de e-mail da equipe, pelo tempo necessário para responder.</li>
          <li>
            Denúncias ficam guardadas mesmo depois que a conta de quem denunciou ou de quem foi denunciado é excluída (sem ligação com a conta apagada), para
            cuidar da segurança de todo mundo e atender a lei. Os bloqueios, as notificações e a chave Pix são apagados junto com a conta, e o aparelho deixa de receber avisos quando você sai da conta nele.
          </li>
          <li>
            Quando você exclui a conta, apagamos na hora o e-mail, o nome, as sessões e a sua participação nas viagens (com o seu lugar nos carros e o seu jeito de ir). As viagens que você organizava
            passam para a pessoa que entrou primeiro; se ninguém mais estiver nela, a viagem é apagada. As despesas e os Pix em que você aparece continuam
            nas contas da viagem, para o saldo do grupo não mudar, mas com o nome "Conta excluída". As suas fotos e curtidas são apagadas junto com a conta.
          </li>
          <li>Cópias de segurança dos provedores são substituídas no ciclo normal deles, e não são usadas para nada além de recuperar o serviço.</li>
        </ul>
      </Secao>

      <Secao titulo="Seus direitos">
        <p>
          Pela LGPD (art. 18), você pode pedir a confirmação e o acesso aos seus dados, a correção, a portabilidade, a exclusão, informações sobre o
          compartilhamento e revogar o consentimento. No app, você mesmo muda o nome e exclui a conta (Perfil → Excluir minha conta). Para o resto, escreva
          para <LinkEmail assunto="Meus dados" />. Respondemos em até 15 dias.
        </p>
        <p>
          Veja também <Link to="/excluir-conta" className="font-semibold text-link underline underline-offset-2 hover:text-link-hover">como excluir a sua conta</Link>. Se
          achar que não resolvemos, você pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
        </p>
      </Secao>

      <Secao titulo="Segurança">
        <p>
          Toda comunicação entre o app e os nossos servidores é criptografada (HTTPS). Códigos de login e sessões ficam guardados só em formato cifrado, e o
          acesso no celular fica no armazenamento seguro do sistema. Para funcionar sem internet, o app guarda no próprio celular uma cópia das suas viagens e
          das contas, e as despesas que você lançou sem conexão até elas subirem. Essa cópia fica só na área do app e é apagada quando você sai da conta. Nenhum sistema é infalível: se acontecer um incidente que traga risco a você, avisamos
          você e a ANPD.
        </p>
      </Secao>

      <Secao titulo="Idade">
        <p>O Viajunto é feito para maiores de 18 anos. Se soubermos que uma conta é de alguém mais novo, ela será excluída.</p>
      </Secao>

      <Secao titulo="Mudanças nesta política">
        <p>
          Quando o app ganhar funções novas (como fotos e vídeos), esta política vai mudar. Mudanças importantes são avisadas no app antes de
          valer, e a data no topo desta página sempre mostra a versão atual.
        </p>
      </Secao>
    </Documento>
  );
}
