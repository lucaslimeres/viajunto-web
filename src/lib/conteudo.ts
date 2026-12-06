import { ClipboardList, Clapperboard, HandCoins, QrCode, Trophy, Wallet, type LucideIcon } from "lucide-react";

export interface Recurso {
  titulo: string;
  texto: string;
  icone: LucideIcon;
  /** Module color: money in pool blue, challenges in sun yellow, the rest in coral. */
  cor: "coral" | "piscina" | "sol";
  /**
   * Selo para o que ainda não está no app, com a versão do docs/planejamento.md que traz o
   * recurso. Quando a versão sair, tire o campo (ou troque o texto, se faltar só uma parte).
   */
  emBreve?: { texto: string; versao: string };
}

const EM_BREVE = "Em breve";

export const RECURSOS: Recurso[] = [
  // Datas, hospedagem e roteiro já existem (1.0 e 1.1); carros, passagens e compras são da 1.4.
  { titulo: "Organização da viagem", texto: "Datas, hospedagem, roteiro, quem vai em qual carro, passagens compradas e lista de compras.", icone: ClipboardList, cor: "coral" },
  { titulo: "Contas sem briga", texto: "Divida igual, por pessoa, por item ou por consumo. Quem bebe paga a cerveja.", icone: Wallet, cor: "piscina" },
  // A nota fiscal chegou na 1.5, por enquanto só para notas de SP.
  { titulo: "Lê a nota fiscal", texto: "Aponte a câmera para o QR Code do cupom e os itens entram sozinhos. Por enquanto, notas de SP.", icone: QrCode, cor: "sol" },
  { titulo: "Acerto via Pix", texto: "Cada pessoa vê quanto deve e para quem, com a chave Pix pronta para copiar.", icone: HandCoins, cor: "piscina" },
  // Desafios e votações chegaram na 1.6; falta a premiação (1.9).
  { titulo: "Desafios e votações", texto: "Crie o que quiser antes, durante e depois da viagem, e feche com uma premiação.", icone: Trophy, cor: "sol", emBreve: { texto: "Premiação em breve", versao: "1.9" } },
  { titulo: "Galeria e vídeo com IA", texto: "Um álbum só do grupo e um vídeo vertical feito com as fotos de todo mundo.", icone: Clapperboard, cor: "coral", emBreve: { texto: "Vídeo em breve", versao: "2.1" } },
];

/** Os dois destaques grandes da landing. Mesma regra do `emBreve` dos recursos. */
export const DESTAQUES_EM_BREVE = { desafios: { texto: "Figurinhas em breve", versao: "1.9" }, video: { texto: EM_BREVE, versao: "2.1" } } as const;

export const PASSOS = [
  { numero: "1", titulo: "Crie a viagem", texto: "Destino, datas e hospedagem em menos de um minuto.", cor: "text-coral" },
  { numero: "2", titulo: "Mande o link no grupo", texto: "Cada amigo entra pelo navegador, sem instalar e sem cadastro longo.", cor: "text-piscina" },
  { numero: "3", titulo: "Viajem e lembrem juntos", texto: "Contas, votações e fotos durante a viagem. No fim, premiação e vídeo.", cor: "text-[#B88400]" },
];

/** Contato público (suporte, privacidade e pedidos de exclusão). Também vai nas fichas das lojas. */
export const EMAIL_CONTATO = "contato@viajunto.com.br";

/** Data em que a política de privacidade e os termos passaram a valer. */
export const VIGENCIA_DOCUMENTOS = "6 de dezembro de 2026";
