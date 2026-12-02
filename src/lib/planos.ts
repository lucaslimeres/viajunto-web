// Plans and prices from the discovery (viajunto-contexto, docs/discovery.md → Monetização).
// Static on purpose: when the API exists, prices may come from it.

export interface Plano {
  id: "gratuito" | "passe-viagem" | "passe-galera" | "assinatura";
  rotulo: string;
  nome: string;
  preco: string;
  periodo: string | null;
  nota: string;
  itens: string[];
  destaque?: "coral" | "noite";
}

export const PLANOS: Plano[] = [
  {
    id: "gratuito",
    rotulo: "Para começar",
    nome: "Gratuito",
    preco: "R$ 0",
    periodo: null,
    nota: "Para grupos de até 8 pessoas.",
    itens: ["Despesas ilimitadas", "Acerto via Pix", "3 desafios por viagem", "1 vídeo com marca d'água"],
  },
  {
    id: "passe-viagem",
    rotulo: "Por viagem",
    nome: "Passe Viagem",
    preco: "R$ 29,90",
    periodo: "por viagem",
    nota: "Até 12 pessoas. Cerca de R$ 2,50 para cada um.",
    itens: ["Divisão por item e por consumo", "Leitura de notas ilimitada", "Desafios ilimitados", "5 vídeos em HD sem marca"],
  },
  {
    id: "passe-galera",
    rotulo: "Mais escolhido",
    nome: "Passe Galera",
    preco: "R$ 49,90",
    periodo: "por viagem",
    nota: "Até 30 pessoas. Cerca de R$ 2,50 para cada um com 20.",
    itens: ["Tudo do Passe Viagem", "3.000 fotos em alta qualidade", "Fotos guardadas por 2 anos", "Relatório em PDF e planilha"],
    destaque: "coral",
  },
  {
    id: "assinatura",
    rotulo: "Quem viaja muito",
    nome: "Assinatura",
    preco: "R$ 119,90",
    periodo: "por ano",
    nota: "Ou R$ 24,90 por mês. Compensa a partir de 3 viagens no ano.",
    itens: ["Todas as suas viagens premium", "Até 30 pessoas por viagem", "Fotos guardadas enquanto durar", "Temas exclusivos de premiação"],
    destaque: "noite",
  },
];
