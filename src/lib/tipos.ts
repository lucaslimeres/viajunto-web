// Contratos com a viajunto-api. Iguais aos do viajunto-mobile (src/lib/tipos.ts) e ao
// README da API. O contato é só do site.

export type AssuntoContato = "duvida" | "parceria" | "imprensa" | "outro";

/** POST /contato: a API manda um e-mail para a equipe, com "responder para" a pessoa. */
export interface PedidoContato {
  nome: string;
  email: string;
  assunto: AssuntoContato;
  mensagem: string;
  /** Campo escondido: gente não preenche, robô sim. */
  site?: string;
}

/** 201 */
export interface RespostaContato {
  enviado: true;
}

// ---- Versão 1.0: conta, viagem e convite ----

/** `notificacoes`: recebe os avisos no celular (1.2). Sem o campo, vale como ligado. */
/** `admin`: entra no painel administrativo (`/admin`). */
/** `foto`: o link da foto de perfil (falta numa API antiga). */
export type Usuario = { id: string; email: string; nome: string | null; notificacoes?: boolean; pix?: ChavePix | null; admin?: boolean; foto?: string | null };

/** POST /auth/entrar */
export type Sessao = { token: string; usuario: Usuario; novo: boolean };

export type Papel = "organizador" | "membro";

export type DadosViagem = { nome: string; destino: string; dataIda: string; dataVolta: string };

/** GET /viagens */
/** `plano` vem da API a partir da 2.0. */
/** `esperandoPasse`: criada para um Passe ainda não pago, com o convite fechado até pagar. */
export type ViagemResumo = DadosViagem & { id: string; papel: Papel; totalMembros: number; plano?: ResumoPlano; esperandoPasse?: boolean };

/**
 * POST /viagens. `paraPasse`: no Gratuito, cria acima do limite esperando o Passe. Desde a 2.1 o
 * destino vem da lista (`destinos`) e pode ficar para depois; o texto `destino` é dos apps antigos.
 */
/** `parceiros` (2.1): os parceiros de viagem que já entram na viagem nova. */
export type NovaViagem = Omit<DadosViagem, "destino"> & { destino?: string; destinos?: EntradaDestino[]; paraPasse?: boolean; parceiros?: string[] };
export type EdicaoViagem = Partial<DadosViagem> & { destinos?: EntradaDestino[] };

/** Quem você bloqueou vem com `bloqueado: true` e o nome "Pessoa bloqueada". */
/** `principal`: quem criou a viagem (só ele faz ou desfaz outro organizador). Falta numa API antiga. */
/** `fantasma` (2.1): quem ainda não tem conta, cadastrado por quem organiza. O `email` dele só vem para quem organiza. */
export type Membro = { id: string; nome: string; foto?: string | null; papel: Papel; principal?: boolean; entrouEm: string; voce: boolean; bloqueado: boolean; fantasma?: boolean; email?: string | null };

/** O envio da foto de perfil: o link para mandar o JPEG direto para o armazenamento. */
export type EnvioFotoPerfil = { envio: { foto: string; tipo: string; tamanhoMaximo: number } };

export type Convite = { codigo: string; link: string };

/** GET /viagens/:id */
/** `plano` vem da API a partir da 2.0. */
/** Os campos da 2.1 (`destinos`, `pendencias`, `locomocao`, `semAcomodacao`, `carros`) faltam numa API antiga. */
export type Viagem = DadosViagem & {
  id: string;
  papel: Papel;
  /** Sou o organizador principal: escolho quem organiza e excluo a viagem. Falta numa API antiga. */
  principal?: boolean;
  convite: Convite;
  membros: Membro[];
  plano?: ResumoPlano;
  esperandoPasse?: boolean;
  destinos?: Destino[];
  pendencias?: Pendencias;
  locomocao?: ResumoLocomocao;
  semAcomodacao?: boolean;
  carros?: boolean;
};

/** GET /convites/:codigo (público) */
export type PreviaConvite = { codigo: string; viagem: DadosViagem; organizador: string | null; totalMembros: number };

/** POST /convites/:codigo/entrar */
export type EntradaConvite = { viagemId: string; jaEraMembro: boolean };

export type Motivo = "ofensivo" | "assedio" | "golpe" | "sexual" | "outro";

/** Viagem: pelo `viagemId` (sendo membro) ou pelo `codigo` do convite. Pessoa: `viagemId` + `usuarioId`. */
export type NovaDenuncia = { alvo: "viagem" | "membro" | "foto"; viagemId?: string; codigo?: string; usuarioId?: string; fotoId?: string; motivo: Motivo; detalhe?: string };

export type PessoaBloqueada = { id: string; nome: string };

// --- 1.1: informações da viagem e roteiro ---

export type Horario = { data: string | null; hora: string | null; nota: string | null };
export type Destaque = { titulo: string; valor: string; detalhe: string | null };
export type Contato = { nome: string; descricao: string | null; telefone: string | null };

/** Check-in, check-out, Wi-Fi, regras da casa, outros cartões e contatos de cada acomodação (decisão 29). Tudo opcional. */
export type InfoHospedagem = {
  checkIn: Horario;
  checkOut: Horario;
  wifi: { rede: string | null; senha: string | null };
  regras: string[];
  destaques: Destaque[];
  contatos: Contato[];
};

export type TipoRoteiro = "passeio" | "deslocamento" | "casa" | "refeicao" | "festa" | "outro";

export type DadosItem = { data: string; hora: string | null; titulo: string; detalhe: string | null; tipo: TipoRoteiro; opcional: boolean };

export type ItemRoteiro = DadosItem & { id: string; vou: boolean; totalVao: number };

export type DiaRoteiro = { data: string; titulo: string | null; aviso: string | null; itens: ItemRoteiro[] };

export type Roteiro = { dias: DiaRoteiro[] };

// ---- Versão 1.2: notificações ----

/** Tipos da 1.2. As versões seguintes acrescentam os seus (despesa, cobrança, votação). */
export type TipoNotificacao = "convite_aceito" | "membro_entrou" | "despesa_nova" | "pagamento_avisado" | "pagamento_confirmado" | "pagamento_recusado" | "pagamento_revertido" | "cobranca" | "carro_passageiro" | "carro_mudanca" | "desafio_novo" | "votacao_encerrada" | "resultado_revelado" | "prova_na_frente" | "figurinha_ganha" | "passe_liberado" | "compra_concluida" | "reembolso_aprovado" | "reembolso_recusado" | "reembolso_concluido" | "papel_mudou" | "roteiro_novo" | (string & {});

/** GET /notificacoes */
export type Notificacao = {
  id: string;
  tipo: TipoNotificacao;
  texto: string;
  viagemId: string | null;
  /** A viagem do aviso. `null`: aviso da conta (compra, reembolso). Sem o campo: API antiga. */
  viagem?: { id: string; nome: string } | null;
  /** Tela que a notificação abre, igual no app e no site (ex.: `/viagens/<id>`). */
  link: string | null;
  lida: boolean;
  criadoEm: string;
};

export type ListaNotificacoes = { naoLidas: number; itens: Notificacao[] };

/** GET /notificacoes/preferencias: a chave geral do celular e cada viagem (decisão 33). */
export type PreferenciasNotificacoes = { celular: boolean; viagens: { id: string; nome: string; dataIda: string; dataVolta: string; ligadas: boolean }[] };

// ---- Versão 1.3: despesas e acerto (valores sempre em centavos) ----

export type TipoPix = "cpf" | "cnpj" | "telefone" | "email" | "aleatoria";
export type ChavePix = { tipo: TipoPix; chave: string };

/** Pessoa nas contas. `id` "excluida" é quem excluiu a conta; `saiu` é quem não está mais na viagem. */
export type PessoaContas = { id: string; nome: string; saiu: boolean };

export type CategoriaDespesa = "mercado" | "bebida" | "comida" | "casa" | "transporte" | "outro";
export type Divisao = "igual" | "participantes" | "valores";

export type DadosDespesa = {
  descricao: string;
  valor: number;
  categoria: CategoriaDespesa;
  /** No "outro": o nome da categoria, que vira uma categoria da viagem (decisão 36). */
  categoriaNome?: string | null;
  pagoPor: string;
  divisao: Divisao;
  participantes?: string[];
  grupoId?: string | null;
  valores?: { usuarioId: string; valor: number }[];
  /** Quanto saiu do cofrinho (2.1), em centavos. O resto foi quem pagou. */
  cofrinho?: number;
};

export type ResumoDespesa = {
  id: string;
  descricao: string;
  valor: number;
  categoria: CategoriaDespesa;
  /** Ausente nas APIs antigas. */
  categoriaNome?: string | null;
  pagoPor: PessoaContas;
  divisao: Divisao;
  /** Nome do grupo de consumo ("Quem bebe"), em "só quem participou". */
  grupo: string | null;
  participantes: number;
  minhaParte: number;
  criadoEm: string;
  podeEditar: boolean;
  /** Quanto saiu do cofrinho (2.1). Falta numa API antiga. */
  cofrinho?: number;
};

export type DetalheDespesa = ResumoDespesa & { grupoId: string | null; criadoPor: PessoaContas | null; partes: { pessoa: PessoaContas; valor: number }[] };

export type Simulacao = { partes: { pessoa: PessoaContas; valor: number }[] };

export type SituacaoPix = "pendente" | "aguardando";

/** GET /viagens/:id/contas */
export type Contas = {
  total: number;
  porPessoa: number;
  pessoas: number;
  /** Positivo: tem a receber. */
  saldo: number;
  devo: { para: PessoaContas; valor: number; situacao: SituacaoPix }[];
  recebo: number;
  paraConfirmar: number;
  despesas: ResumoDespesa[];
  /** As categorias que a galera criou no "Outros" (ausente nas APIs antigas). */
  categorias?: string[];
  /** O cofrinho (2.1). Nulo: ninguém deu nada ainda. Falta numa API antiga. */
  cofrinho?: { disponivel: number; dado: number } | null;
  /** Os acertos já feitos, o mais novo primeiro (decisão 41). Falta numa API antiga. */
  acertos?: AcertoFeito[];
};

/** Um Pix confirmado. `podeReverter`: quem recebeu, quem organiza ou quem registrou o de quem não tem conta. */
export type AcertoFeito = { id: string; de: PessoaContas; para: PessoaContas; valor: number; confirmadoEm: string; podeReverter: boolean };

export type Transferencia = { de: PessoaContas; para: PessoaContas; valor: number; situacao: SituacaoPix; pagamentoId: string | null };

/** GET /viagens/:id/acerto */
export type Acerto = {
  semSimplificar: number;
  transferencias: Transferencia[];
  minhas: { para: PessoaContas; valor: number; situacao: SituacaoPix; pagamentoId: string | null; pix: (ChavePix & { copiaECola: string }) | null }[];
  paraConfirmar: { id: string; de: PessoaContas; valor: number; criadoEm: string }[];
  meusAvisos: { id: string; para: PessoaContas; valor: number; criadoEm: string }[];
  pagas: { id: string; de: PessoaContas; para: PessoaContas; valor: number; confirmadoEm: string }[];
  saldos: { pessoa: PessoaContas; saldo: number }[];
};

export type GrupoConsumo = { id: string; nome: string; membros: string[] };

// --- 1.4: logística ---

/** Pessoa nas telas de carros e compras. Quem você bloqueou vem como "Pessoa bloqueada". */
export type PessoaViagem = { id: string; nome: string; voce: boolean };

export type Carro = {
  id: string;
  nome: string;
  /** Contando quem dirige. */
  lugares: number;
  alugado: boolean;
  reservado: boolean;
  saida: string | null;
  motorista: PessoaViagem | null;
  /** Quem dirige vem primeiro. */
  ocupantes: PessoaViagem[];
  vagas: number;
  estou: boolean;
  podeEditar: boolean;
};

export type ModoTransporte = "passagem" | "por_conta";

/** GET /viagens/:id/logistica */
export type Logistica = {
  carros: Carro[];
  semCarro: PessoaViagem[];
  outros: { pessoa: PessoaViagem; modo: ModoTransporte; comprada: boolean; detalhe: string | null }[];
  eu: { modo: "carro" | ModoTransporte | null; carroId: string | null; motorista: boolean; comprada: boolean; detalhe: string | null };
};

export type DadosCarro = { nome: string; lugares: number; alugado: boolean; reservado: boolean; saida: string | null };

export type DadosTransporte = { modo: ModoTransporte; comprada: boolean; detalhe: string | null };

export type ItemCompra = {
  id: string;
  nome: string;
  quantidade: string | null;
  responsavel: PessoaViagem | null;
  comprado: boolean;
  compradoPor: PessoaViagem | null;
  criadoEm: string;
  /** Opcional (decisão 41). Falta numa API antiga. */
  observacao?: string | null;
};

/** GET /viagens/:id/compras: primeiro o que falta. */
/** `podeEditar`: quem organiza põe, muda e apaga itens; a galera só marca o que comprou. Falta numa API antiga. */
export type ListaCompras = { podeEditar?: boolean; itens: ItemCompra[]; faltam: number; comprados: number };

export type DadosItemCompra = { nome: string; quantidade: string | null; responsavelId: string | null; observacao?: string | null };

// --- 1.5: nota fiscal ---

/** Valores em centavos. `valor` é o total do item na nota. */
export type ItemNota = { descricao: string; quantidade: number; unidade: string; valorUnitario: number; valor: number };

/** A NFC-e lida. `total` é o que foi pago (com desconto); `lancada`: já virou despesa. */
export type NotaFiscal = {
  id: string;
  chave: string;
  emitente: { nome: string; cnpj: string | null };
  emitidaEm: string | null;
  total: number;
  itens: ItemNota[];
  despesaId: string | null;
  lancada: boolean;
};

/** Para quem vai cada item, na ordem da nota. */
export type ItensNota = { participantes: string[] }[];

/** POST /viagens/:id/notas/:notaId/simular: os itens ajustados ao total pago e a parte de cada um. */
export type SimulacaoNota = { itens: { valor: number }[]; partes: { pessoa: PessoaContas; valor: number }[]; minhaParte: number };

export type DadosLancarNota = { itens: ItensNota; pagoPor: string; descricao?: string; categoria?: CategoriaDespesa };

// --- 1.6: desafios e votações ---

export type TipoDesafio = "votacao" | "desafio";
/** pessoas: vota em alguém do grupo; opcoes: nas opções escritas. */
export type AlvoVotacao = "pessoas" | "opcoes";
export type MomentoDesafio = "antes" | "durante" | "depois";
/** Aberta: dá para votar. Encerrada: espera alguém revelar. Revelada: o resultado aparece para todos. */
export type SituacaoDesafio = "aberta" | "encerrada" | "revelada";

/** Para pessoas, o `id` da opção é o da pessoa. */
export type OpcaoVotacao = { id: string; texto: string; pessoa: PessoaViagem | null };

/** Calculado na API. `eleitores` só quando a votação não é anônima. */
export type ResultadoOpcao = OpcaoVotacao & { votos: number; porcentagem: number; posicao: number; vencedor: boolean; eleitores: PessoaViagem[] | null };

/** GET /viagens/:id/desafios/:desafioId. O `resultado` só vem depois de revelado. */
export type Desafio = {
  id: string;
  tipo: TipoDesafio;
  titulo: string;
  alvo: AlvoVotacao;
  quando: MomentoDesafio;
  /** No desafio, como se prova: "grupo" (o grupo vota em quem cumpriu) ou "foto" (1.7: vence quem tirou a foto primeiro). */
  prova: ProvaDesafio | null;
  valeFigurinha: boolean;
  anonimo: boolean;
  status: SituacaoDesafio;
  encerraEm: string | null;
  reveladoEm: string | null;
  reveladoPor: PessoaViagem | null;
  criadoPor: PessoaViagem | null;
  criadoEm: string;
  opcoes: OpcaoVotacao[];
  membros: number;
  votaram: number;
  naoVotaram: PessoaViagem[];
  meuVoto: string | null;
  podeEncerrar: boolean;
  podeApagar: boolean;
  resultado: { votos: number; opcoes: ResultadoOpcao[] } | null;
  /** Desafio com foto (1.7): as provas, da foto mais cedo para a mais tarde. `votaram` conta quem mandou. */
  provas?: Prova[] | null;
  minhaProva?: string | null;
};

export type ProvaDesafio = "grupo" | "foto";
export type Prova = { posicao: number; naFrente: boolean; foto: Foto };

export type DadosDesafio = {
  tipo: TipoDesafio;
  titulo: string;
  alvo: AlvoVotacao;
  opcoes: string[];
  quando: MomentoDesafio;
  prova: ProvaDesafio;
  valeFigurinha: boolean;
  anonimo: boolean;
  encerraEm: string | null;
};

// --- 1.7: galeria e provas com foto ---

/** Uma foto da galeria. `url` é a miniatura; os links valem por algumas horas. */
export type Foto = {
  id: string;
  url: string;
  urlGrande: string;
  largura: number;
  altura: number;
  /** Quando foi tirada; sem o horário na foto, quando foi enviada (`semHorario`). */
  tiradaEm: string;
  semHorario: boolean;
  legenda: string | null;
  autor: PessoaViagem;
  curtidas: number;
  curti: boolean;
  desafio: { id: string; titulo: string } | null;
  podeApagar: boolean;
};

/** GET /viagens/:id/fotos */
export type Galeria = { total: number; pessoas: number; fotos: Foto[] };

export type DadosFoto = { largura: number; altura: number; tiradaEm: string | null; legenda?: string | null; desafioId?: string | null };

/** POST /viagens/:id/fotos: os links para mandar a foto e a miniatura direto para o armazenamento. */
export type EnvioFoto = { id: string; envio: { foto: string; miniatura: string; tipo: string; tamanhoMaximo: { foto: number; miniatura: number } } };

// --- Premiação (1.9) ---

/** Uma figurinha do álbum: quem levou uma votação ou um desafio que vale figurinha. */
export type Figurinha = {
  numero: number;
  desafioId: string;
  tipo: TipoDesafio;
  titulo: string;
  vencedorId: string;
  vencedor: { texto: string; pessoa: PessoaViagem | null };
  /** Nulo no desafio com foto. */
  votos: number | null;
  foto: { id: string; url: string; tiradaEm: string } | null;
  ganhouEm: string;
  /** Caminho do PNG para os stories, na API (com o token). */
  card: string;
};

export type Premiacao = { viagem: { id: string; nome: string }; figurinhas: Figurinha[]; faltam: number };

// --- 2.0: planos e pagamento ---

export type Passe = "viagem" | "galera";
export type NomePlano = "gratuito" | Passe;
export type PlanoAssinatura = "mensal" | "anual";
export type OrigemPlano = "gratuito" | "passe" | "assinatura";

/** `null`: sem limite. */
export type LimitesPlano = { membros: number; /** Nulo: sem limite de pessoas. Ausente nas APIs antigas. */ pessoas?: number | null; desafios: number | null; fotos: number; notas: number | null; porItem: boolean; marcaDagua: boolean };

export type ResumoPlano = { plano: NomePlano; nome: string; origem: OrigemPlano; membros: number; pessoas?: number | null };

export type Catalogo = {
  passes: { passe: Passe; nome: string; valor: number; limites: LimitesPlano }[];
  assinaturas: { plano: PlanoAssinatura; nome: string; valor: number }[];
  gratuito: { nome: string; limites: LimitesPlano; viagensAtivas: number };
  /** Para tokenizar o cartão direto na Pagar.me. `null`: a compra ainda não abriu. */
  chavePublica: string | null;
  /** `false`: a compra fica só no site. */
  compraNoApp: boolean;
  /** A compra pela loja (só no app). */
  lojas?: { apple: boolean; google: boolean; produtos: Record<string, string> };
};

export type CartaoSalvo = { id: string; bandeira: string | null; final: string | null; validade: string | null; principal: boolean };

export type SituacaoAssinatura = "ativa" | "atrasada" | "cancelada";
export type Assinatura = { plano: PlanoAssinatura; nome: string; valor: number; situacao: SituacaoAssinatura; valeAte: string; cartaoId: string | null; origem?: "pagarme" | "apple" | "google" };

export type Cobranca = { cadastro: boolean; cartoes: CartaoSalvo[]; assinatura: Assinatura | null };

export type SituacaoCompra = "aguardando" | "paga" | "falhou" | "expirada" | "estornada";
export type CompraPasse = {
  id: string;
  viagemId: string | null;
  passe: Passe;
  nome: string;
  valor: number;
  /** "loja": comprado pelo app, na App Store ou no Google Play. */
  metodo: "pix" | "cartao" | "loja" | "cortesia";
  situacao: SituacaoCompra;
  pix: { copiaCola: string; expiraEm: string | null } | null;
  cartaoFinal: string | null;
  pagaEm: string | null;
  criadoEm: string;
};

export type PlanoViagem = {
  plano: NomePlano;
  nome: string;
  origem: OrigemPlano;
  limites: LimitesPlano;
  uso: { membros: number; desafios: number; fotos: number; notas: number };
  opcoes: { passe: Passe; nome: string; valor: number; membros: number; pessoas?: number | null }[];
  /** Quem organiza (e ainda não assina) pode liberar a viagem com a Assinatura. */
  podeAssinar?: boolean;
  /** Criada para o Passe: o convite abre quando ele for pago. */
  esperandoPasse?: boolean;
  compraAguardando: CompraPasse | null;
};

// --- Painel administrativo (/admin) ---------------------------------------------------------

export type PlanoAdmin = { plano: NomePlano; nome: string; origem: OrigemPlano };
export type Soma = { quantidade: number; valor: number };

/** GET /admin/painel */
export type PainelAdmin = {
  usuarios: { total: number; novos7: number; novos30: number };
  viagens: { total: number; ativas: number; ativasComPasse: { viagem: number; galera: number }; mediaDePessoas: number };
  uso: { despesas: number; fotos: number; desafios: number; notas: number };
  /** Viagens ativas com cada configuração pendente (2.1). */
  pendentes?: { destinos: number; acomodacao: number; locomocao: number };
  receita: { mes: string; valor: number; vendas: number; mesAnterior: number };
  assinaturas: { mensal: number; anual: number; total: number; mrr: number };
  serie: { dia: string; usuarios: number; viagens: number }[];
};

export type CompraAdmin = {
  id: string;
  passe: Passe;
  nome: string;
  valor: number;
  metodo: "pix" | "cartao" | "loja" | "cortesia";
  situacao: SituacaoCompra;
  observacao: string | null;
  criadoEm: string;
  pagaEm: string | null;
  viagem?: { id: string; nome: string } | null;
  comprador: { nome: string | null; email: string } | null;
  /** Pela loja: qual. */
  loja: "apple" | "google" | null;
  /** A equipe pode cancelar (`POST /admin/compras/:id/cancelar`). */
  podeCancelar: boolean;
  /** Cancelada: como o dinheiro voltou e, se foi a equipe, o motivo. `na_loja`: App Store, que só a Apple reembolsa. */
  cancelamento: { estorno: EstornoAdmin | null; pelaEquipe: boolean; motivo: string | null } | null;
};
export type EstornoAdmin = "estornado" | "processando" | "na_loja";

/** GET /admin/financeiro */
export type FinanceiroAdmin = {
  mes: string;
  passes: { total: Soma; porPasse: Record<Passe, Soma>; porMetodo: { pix: Soma; cartao: Soma; loja: Soma }; cortesias: number };
  assinaturas: { mensal: number; anual: number; total: number; mrr: number; novas: number; canceladas: number };
  compras: CompraAdmin[];
  /** As Assinaturas que valeram no mês (decisão 44). Opcional: a API antiga não manda. */
  listaDeAssinaturas?: AssinaturaAdmin[];
};

/** Uma Assinatura no painel (decisão 44). */
export type AssinaturaAdmin = {
  id: string;
  plano: "mensal" | "anual";
  nome: string;
  valor: number;
  origem: "pagarme" | "apple" | "google";
  situacao: "ativa" | "atrasada" | "cancelada";
  /** Ainda vale (o `valeAte` não passou). */
  vigente: boolean;
  criadoEm: string;
  valeAte: string;
  canceladaEm: string | null;
  assinante: { nome: string | null; email: string } | null;
  /** `renovacao`: para de cobrar e vale até o fim do período; `agora`: termina já e estorna a última cobrança. */
  podeCancelar: { renovacao: boolean; agora: boolean };
  /** Por que a equipe não cancela (a da App Store). */
  aviso: string | null;
  cancelamento: { pelaEquipe: boolean; motivo: string | null; estorno: "estornado" | "processando" | null } | null;
};

export type FiltroViagensAdmin = "todas" | "ativas" | "pagas" | "gratuitas" | "esperando" | "pendentes";

export type ViagemAdmin = DadosViagem & {
  id: string;
  criadoEm: string;
  ativa: boolean;
  membros: number;
  plano: PlanoAdmin;
  esperandoPasse: boolean;
  organizador: { id: string; nome: string | null; email: string } | null;
};

/** GET /admin/viagens */
export type ListaViagensAdmin = { itens: ViagemAdmin[]; total: number; pagina: number; porPagina: number };

/** GET /admin/viagens/:id */
export type DetalheViagemAdmin = DadosViagem & {
  id: string;
  criadoEm: string;
  ativa: boolean;
  plano: PlanoAdmin & { membros: number };
  esperandoPasse: boolean;
  membros: { id: string; nome: string | null; email: string; papel: Papel; entrouEm: string }[];
  uso: { despesas: number; fotos: number; desafios: number; notas: number };
  compras: CompraAdmin[];
  cortesias: Passe[];
  /** Destinos, acomodação e locomoção (2.1). */
  configuracao?: {
    pendencias: Pendencias;
    destinos: string[];
    semAcomodacao: boolean;
    acomodacoes: { id: string; tipo: TipoAcomodacao; nome: string; endereco: string; aluguelValor: number | null; aluguelParcelas: number }[];
    locomocao: ResumoLocomocao;
    trechos: { tipo: MeioComTrecho; descricao: string | null; saidaData: string; saidaHora: string }[];
  };
};

export type Administrador = { id: string | null; nome: string | null; email: string; fixo: boolean; criadoEm: string | null; criadoPor: string | null };

// --- Minhas compras e cancelamento com reembolso (decisão 32) ---

/** O pedido de cancelamento de uma compra, do lado de quem comprou. */
export type CancelamentoDaCompra = {
  situacao: "pedido" | "aprovado" | "recusado";
  motivo: string | null;
  pedidoEm: string;
  decididoEm: string | null;
  resposta: string | null;
  estorno: "estornado" | "processando" | null;
  /** A equipe cancelou pelo painel, sem pedido. */
  pelaEquipe?: boolean;
};
/** Uma compra de `GET /eu/compras`. `rotulo` e `detalhe` vêm prontos para a tela. */
export type MinhaCompra = {
  id: string;
  passe: Passe;
  nome: string;
  valor: number;
  metodo: "pix" | "cartao" | "loja";
  formaDePagar: string;
  situacao: "paga" | "estornada";
  pagaEm: string;
  viagem: { id: string; nome: string } | null;
  rotulo: string;
  detalhe: string | null;
  podeCancelar: boolean;
  cancelarAte: string | null;
  aviso: string | null;
  cancelamento: CancelamentoDaCompra | null;
};
export type MinhasCompras = { prazoDias: number; compras: MinhaCompra[] };

/** Um pedido de cancelamento no painel (`GET /admin/cancelamentos`). */
export type CancelamentoAdmin = {
  id: string;
  situacao: "pedido" | "estornando" | "aprovado" | "recusado";
  motivo: string | null;
  pedidoEm: string;
  decididoEm: string | null;
  decididoPor: string | null;
  resposta: string | null;
  estorno: EstornoAdmin | null;
  erro: string | null;
  /** A equipe cancelou pelo painel (o motivo vem em `resposta`). */
  pelaEquipe: boolean;
  pessoa: { id: string; nome: string | null; email: string } | null;
  compra: { id: string; nome: string; valor: number; metodo: CompraAdmin["metodo"]; loja: "apple" | "google" | null; formaDePagar: string; pagaEm: string; situacao: "paga" | "estornada"; viagem: { id: string; nome: string } | null };
};
export type FiltroCancelamentos = "pendentes" | "todos";

/** Os serviços de fora com uma opção gratuita e uma paga (decisão 28). */
export type ServicoIntegracao = "lugares" | "notas";
export type OpcaoIntegracao = { id: string; nome: string; tipo: "gratuita" | "paga"; descricao: string; ativa: boolean; prioridade: number; configurada: boolean };
export type Integracao = { servico: ServicoIntegracao; nome: string; opcoes: OpcaoIntegracao[]; atualizadoEm: string | null; atualizadoPor: string | null };

// --- 2.1: destinos, acomodação e locomoção ---

/** GET /lugares/paises */
export type Pais = { codigo: string; nome: string; temEstado: boolean; rotuloEstado: string | null };
/** GET /lugares/sugestoes */
export type SugestaoLugar = { id: string; texto: string; secundario: string | null };
export type TipoBuscaLugar = "estado" | "cidade" | "endereco";

/** O que vai para a API: o lugar escolhido na lista e a sessão da busca (o Google cobra por sessão). */
export type EntradaDestino = { lugarId: string; sessao?: string };
export type Destino = {
  id: string;
  lugarId: string;
  paisCodigo: string;
  paisNome: string;
  estadoNome: string | null;
  estadoSigla: string | null;
  cidadeNome: string;
  /** "Ubatuba, SP" ou "Lisboa, Portugal". */
  nome: string;
  lat: number | null;
  lng: number | null;
};

export type Pendencias = { destinos: boolean; acomodacao: boolean; locomocao: boolean };

export type TipoAcomodacao = "hotel" | "pousada" | "hostel" | "casa_alugada" | "casa_conhecido";
export type ReservaPessoa = { usuarioId: string; nome: string; voce: boolean; reservou: boolean };
export type ParcelaPessoa = { numero: number; valor: number; paga: boolean };
export type AluguelPessoa = { usuarioId: string; nome: string; voce: boolean; cota: number; parcelas: ParcelaPessoa[]; quitado: boolean };
/** Uma pessoa num quarto ou sem quarto (decisão 45). */
export type PessoaQuarto = { usuarioId: string; nome: string; voce: boolean };
export type Quarto = { id: string; nome: string; vagas: number | null; pessoas: PessoaQuarto[]; euEstou: boolean; cheio: boolean; podeEditar: boolean };
/** Os quartos da acomodação (decisão 45). No hotel e na pousada, `todos` criam; na casa, quem organiza. */
export type Quartos = { quemCria: "todos" | "organizador"; podeCriar: boolean; lista: Quarto[]; semQuarto: PessoaQuarto[] };
export type DadosQuarto = { nome?: string | null; vagas?: number | null; pessoas?: string[] };
export type Acomodacao = {
  id: string;
  tipo: TipoAcomodacao;
  nome: string;
  endereco: string;
  complemento: string | null;
  lugarId: string;
  lat: number | null;
  lng: number | null;
  /** Link do endereço no Google Maps. */
  mapa: string;
  link: string | null;
  /** Hotel, pousada e hostel: quem já reservou. */
  reservas: ReservaPessoa[] | null;
  /** Casa alugada: o valor (nulo até quem organiza preencher), as parcelas e a parte de cada um. */
  aluguel: { valor: number | null; parcelas: number; pessoas: AluguelPessoa[] } | null;
  /** As fotos do lugar, com título opcional (decisão 40). A API antiga não manda. */
  fotos?: FotoAcomodacao[];
  /** Quem dorme com quem (decisão 45). Nulo no hostel; a API antiga não manda. */
  quartos?: Quartos | null;
} & InfoHospedagem;
/** Uma foto da acomodação: a miniatura (`url`) e a grande, pelos links assinados. */
export type FotoAcomodacao = { id: string; url: string; urlGrande: string; largura: number; altura: number; titulo: string | null; criadoEm: string };
/** GET /viagens/:id/acomodacoes */
export type Acomodacoes = { semAcomodacao: boolean; podeEditar: boolean; acomodacoes: Acomodacao[] };
export type DadosAcomodacao = {
  tipo: TipoAcomodacao;
  nome: string;
  /** Só quando o endereço mudou. */
  lugarId?: string;
  sessao?: string;
  complemento: string | null;
  link: string | null;
  aluguelValor: number | null;
  aluguelParcelas: number;
} & Partial<InfoHospedagem>;

export type MeioLocomocao = "onibus" | "trem" | "metro" | "aviao" | "carro";
export type MeioComTrecho = Exclude<MeioLocomocao, "carro">;
export type ModoLocomocao = "cada_um" | "definida";
/** `modo` nulo: ainda não definida. */
export type ResumoLocomocao = { modo: ModoLocomocao | null; meios: MeioLocomocao[] };
export type DadosTrecho = {
  tipo: MeioComTrecho;
  descricao: string | null;
  saidaData: string;
  saidaHora: string;
  chegadaData: string | null;
  chegadaHora: string | null;
  link: string | null;
};
export type Trecho = DadosTrecho & { id: string };
/** GET /viagens/:id/locomocao */
export type Locomocao = ResumoLocomocao & { carros: boolean; podeEditar: boolean; trechos: Trecho[] };

// --- 2.1: fantasma, cofrinho, parceiros de viagem e a lista por planilha ---

export type DadosFantasma = { nome: string; email?: string | null };

/** GET /viagens/:id/cofrinho. `liberado`: só nos planos pagos. */
export type Cofrinho = {
  liberado: boolean;
  podeEditar: boolean;
  dado: number;
  usado: number;
  devolvido: number;
  disponivel: number;
  aportes: { pessoa: PessoaContas; valor: number; saiu: boolean }[];
  despesas: { id: string; descricao: string; valor: number; cofrinho: number; criadoEm: string }[];
  devolucoes: { id: string; para: PessoaContas; valor: number; criadoEm: string }[];
};

/** GET /eu/parceiros. `email` só dos fantasmas que eu cadastrei. */
export type Parceiro = { id: string; nome: string; foto: string | null; fantasma: boolean; email?: string | null; viagensJuntos: number };

/** GET /viagens/:id/compras/planilha: o formato da planilha, as colunas na ordem. */
export type FormatoPlanilha = {
  liberado: boolean;
  podeEnviar: boolean;
  maximoItens: number;
  colunas: { titulo: string; obrigatoria: boolean; maximo: number; exemplo: string; ajuda: string }[];
};
