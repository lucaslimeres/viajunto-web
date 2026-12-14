import { Car, ClipboardList, HandCoins, ImagePlus, ListChecks, QrCode, ShoppingCart, Split, Sticker, Trophy, Vote, Wallet, WifiOff, type LucideIcon } from "lucide-react";

/** Cor do módulo: dinheiro no azul piscina, desafios no amarelo, o resto no coral. */
export type CorModulo = "coral" | "piscina" | "sol";

export interface Recurso {
  titulo: string;
  texto: string;
  icone: LucideIcon;
  cor: CorModulo;
  /**
   * Selo para o que ainda não está no app, com a versão do docs/planejamento.md que traz o
   * recurso. Quando a versão sair, tire o campo (ou troque o texto, se faltar só uma parte).
   * A identidade 2.2 pede só funções que o app já tem na landing: use o selo com parcimônia.
   */
  emBreve?: { texto: string; versao: string };
}

/** A fileira logo abaixo do topo: o que a galera tem no app, num relance. */
export const RECURSOS: Recurso[] = [
  { titulo: "Roteiro e casa", texto: "O que rola em cada dia, onde a galera fica, check-in, Wi-Fi e regras.", icone: ListChecks, cor: "coral" },
  { titulo: "Contas divididas", texto: "Igual, por pessoa, por item ou por consumo. Quem bebe paga a cerveja.", icone: Wallet, cor: "piscina" },
  { titulo: "Acerto no Pix", texto: "Cada um vê quanto deve e para quem, com a chave Pix pronta para copiar.", icone: HandCoins, cor: "piscina" },
  { titulo: "Desafios e votações", texto: "A galera cria, vota e o resultado é revelado junto.", icone: Trophy, cor: "sol" },
  { titulo: "Fotos do grupo", texto: "Um álbum só da viagem, com as fotos de todo mundo.", icone: ImagePlus, cor: "coral" },
  { titulo: "Lista de compras", texto: "O mercado do grupo e quem compra o quê.", icone: ShoppingCart, cor: "coral" },
];

/** Os cartões grandes de "Funções", com o detalhe de cada uma. */
export const FUNCOES: Recurso[] = [
  // A nota fiscal chegou na 1.5, por enquanto só para notas de SP.
  { titulo: "Lê a nota fiscal pelo QR Code", texto: "A despesa entra item por item. Por enquanto, notas de SP.", icone: QrCode, cor: "piscina" },
  { titulo: "Divide do jeito da galera", texto: "Igual, por grupo de consumo ou por item da nota.", icone: Split, cor: "piscina" },
  { titulo: "Desafios e votações", texto: "A galera cria, vota e o resultado é revelado junto.", icone: Vote, cor: "sol" },
  { titulo: "Álbum de figurinhas", texto: "Quem vence vira figurinha, pronta para os stories.", icone: Sticker, cor: "sol" },
  { titulo: "Locomoção sem confusão", texto: "Ônibus, avião, carros e quem vai em qual carro.", icone: Car, cor: "coral" },
  { titulo: "Casa organizada", texto: "Acomodação, roteiro e a lista do mercado num lugar só.", icone: ClipboardList, cor: "coral" },
  // A 1.8 trouxe as despesas sem internet, só no app.
  { titulo: "Funciona sem internet", texto: "No app, a despesa fica guardada e sobe quando o sinal voltar.", icone: WifiOff, cor: "piscina" },
];

export const PASSOS = [
  { numero: "1", titulo: "Crie a viagem", texto: "Destino, datas e hospedagem em menos de um minuto.", cor: "coral" },
  { numero: "2", titulo: "Mande o link no grupo", texto: "A galera entra pelo app ou pelo navegador, sem cadastro longo.", cor: "piscina" },
  { numero: "3", titulo: "Viaje junto", texto: "Contas, votações e fotos durante a viagem. No fim, o álbum de figurinhas.", cor: "sol" },
] as const;

/** Perguntas da seção "Dúvidas". Só o que o app já faz. */
export const DUVIDAS = [
  {
    pergunta: "Todo mundo precisa instalar o app?",
    resposta: "Não. Quem organiza manda o link no grupo e cada um escolhe: entra pelo app (iPhone ou Android) ou pelo navegador, com o e-mail.",
  },
  {
    pergunta: "Quanto custa?",
    resposta:
      "É grátis para grupos de até 8 pessoas. Para grupos maiores ou para liberar tudo, tem o Passe, pago uma vez por viagem, que dá para lançar como despesa e dividir com a galera. Quem viaja muito pode assinar.",
  },
  {
    pergunta: "Como eu pago o Passe ou a Assinatura?",
    resposta: "No app, pela App Store ou pelo Google Play. No site, no Pix ou no cartão.",
  },
  {
    pergunta: "O Viajunto mexe no meu dinheiro?",
    resposta: "Não. Ele mostra quem deve quanto para quem e deixa a chave Pix pronta para copiar. O pagamento é feito no app do seu banco.",
  },
  {
    pergunta: "Funciona sem internet?",
    resposta: "No app, dá para lançar despesas sem sinal: elas ficam guardadas no celular e sobem sozinhas quando a conexão voltar.",
  },
  {
    pergunta: "Lê nota fiscal de qualquer estado?",
    resposta: "Por enquanto, só as notas fiscais de consumidor (NFC-e) de São Paulo. Nos outros estados, a despesa se lança à mão.",
  },
];

/** Links das lojas (iguais ao `.env.production` do viajunto-mobile). */
export const LOJAS = {
  apple: "https://apps.apple.com/app/id6842515503",
  google: "https://play.google.com/store/apps/details?id=br.com.uben.viajunto",
};

/** Contato público (suporte, privacidade e pedidos de exclusão). Também vai nas fichas das lojas. */
export const EMAIL_CONTATO = "contato@viajuntoapp.com.br";

/** Data em que a política de privacidade e os termos passaram a valer. */
export const VIGENCIA_DOCUMENTOS = "6 de dezembro de 2026";
