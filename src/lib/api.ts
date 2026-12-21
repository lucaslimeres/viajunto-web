import { config } from "./config";
import type { DadosQuarto, AssinaturaAdmin, Cofrinho, DadosFantasma, FormatoPlanilha, Parceiro, Papel, PreferenciasNotificacoes, CancelamentoAdmin, FiltroCancelamentos, MinhaCompra, MinhasCompras, Integracao, ServicoIntegracao, Acomodacoes, DadosAcomodacao, DadosTrecho, EdicaoViagem, Locomocao, ModoLocomocao, MeioLocomocao, Pais, SugestaoLugar, TipoBuscaLugar, Administrador, DetalheViagemAdmin, FiltroViagensAdmin, FinanceiroAdmin, ListaViagensAdmin, PainelAdmin, Assinatura, CartaoSalvo, Catalogo, Cobranca, CompraPasse, Passe, PlanoAssinatura, PlanoViagem, Premiacao, DadosDesafio, Desafio, DadosFoto, EnvioFoto, Foto, Galeria, Carro, DadosCarro, DadosItemCompra, DadosTransporte, ListaCompras, Logistica, Convite, DadosItem, NovaViagem, DiaRoteiro, EntradaConvite, ItemRoteiro, ListaNotificacoes, NovaDenuncia, PedidoContato, PessoaBloqueada, PreviaConvite, RespostaContato, Roteiro, Sessao, Usuario, Viagem, ViagemResumo, Acerto, ChavePix, Contas, DadosDespesa, DetalheDespesa, GrupoConsumo, ResumoDespesa, Simulacao, DadosLancarNota, ItensNota, NotaFiscal, SimulacaoNota, EnvioFotoPerfil } from "./tipos";

/** Error coming from the API: `{ erro, codigo }` with a pt-BR message ready for the UI. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly codigo: string | null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Message to show for any error: the API's pt-BR text, or a fallback. */
export function mensagemErro(erro: unknown, padrao = "Algo deu errado. Tente de novo."): string {
  return erro instanceof ApiError ? erro.message : padrao;
}

interface Opcoes {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Token da sessão. Sem passar, usa o da sessão atual; `null` manda sem token. */
  token?: string | null;
}

let lerToken: () => string | null = () => null;
let aoExpirar: () => void = () => {};

/** A sessão (lib/sessao.tsx) diz de onde vem o token e o que fazer quando a API recusa (401). */
export function configurarAuth(ler: () => string | null, expirou: () => void) {
  lerToken = ler;
  aoExpirar = expirou;
}

export async function request<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  if (!config.apiUrl) {
    throw new ApiError(0, "Essa parte do Viajunto abre em breve.", "api_indisponivel");
  }
  const headers: Record<string, string> = {};
  if (opcoes.body !== undefined) headers["Content-Type"] = "application/json";
  const token = opcoes.token === undefined ? lerToken() : opcoes.token;
  if (token) headers.Authorization = `Bearer ${token}`;

  let resposta: Response;
  try {
    resposta = await fetch(`${config.apiUrl}${caminho}`, {
      method: opcoes.method ?? "GET",
      headers,
      body: opcoes.body !== undefined ? JSON.stringify(opcoes.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Sem conexão com o servidor. Confira sua internet e tente de novo.", "sem_conexao");
  }

  const corpo = resposta.status === 204 ? null : await resposta.json().catch(() => null);
  if (!resposta.ok) {
    // Sessão vencida ou encerrada em outro lugar: volta para o login.
    if (resposta.status === 401 && token && opcoes.token === undefined) aoExpirar();
    const mensagem = (corpo as { erro?: string } | null)?.erro ?? "Algo deu errado. Tente de novo.";
    throw new ApiError(resposta.status, mensagem, (corpo as { codigo?: string } | null)?.codigo ?? null);
  }
  return corpo as T;
}

/** Um arquivo da API (o card PNG da figurinha, 1.9), com o token da sessão. */
export async function baixar(caminho: string): Promise<Blob> {
  if (!config.apiUrl) throw new ApiError(0, "Essa parte do Viajunto abre em breve.", "api_indisponivel");
  const token = lerToken();
  let resposta: Response;
  try {
    resposta = await fetch(`${config.apiUrl}${caminho}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch {
    throw new ApiError(0, "Sem conexão com o servidor. Confira sua internet e tente de novo.", "sem_conexao");
  }
  if (!resposta.ok) throw new ApiError(resposta.status, "Não conseguimos preparar a figurinha. Tente de novo.", null);
  return resposta.blob();
}

/**
 * Baixa um arquivo que a API monta (o relatório da viagem), com o token. Devolve o arquivo e o
 * nome que a API deu; se a API recusar, lança o `ApiError` com a mensagem dela (ex.: o limite do plano).
 */
export async function baixarArquivo(caminho: string, nomePadrao: string): Promise<{ arquivo: Blob; nome: string }> {
  if (!config.apiUrl) throw new ApiError(0, "Essa parte do Viajunto abre em breve.", "api_indisponivel");
  const token = lerToken();
  let resposta: Response;
  try {
    resposta = await fetch(`${config.apiUrl}${caminho}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch {
    throw new ApiError(0, "Sem conexão com o servidor. Confira sua internet e tente de novo.", "sem_conexao");
  }
  if (!resposta.ok) {
    const corpo = (await resposta.json().catch(() => null)) as { erro?: string; codigo?: string } | null;
    throw new ApiError(resposta.status, corpo?.erro ?? "Não deu para baixar. Tente de novo.", corpo?.codigo ?? null);
  }
  const nome = /filename="([^"]+)"/.exec(resposta.headers.get("Content-Disposition") ?? "")?.[1] ?? nomePadrao;
  return { arquivo: await resposta.blob(), nome };
}

/** `/viagens/:id`, com o id escapado. */
const v = (viagemId: string) => `/viagens/${encodeURIComponent(viagemId)}`;

export const api = {
  /** Formulário "Fale com a gente" do site. */
  enviarContato: (dados: PedidoContato) => request<RespostaContato>("/contato", { method: "POST", body: dados, token: null }),

  pedirCodigo: (email: string) => request<null>("/auth/codigo", { method: "POST", body: { email }, token: null }),
  entrar: (email: string, codigo: string) => request<Sessao>("/auth/entrar", { method: "POST", body: { email, codigo }, token: null }),
  sair: () => request<null>("/auth/sair", { method: "POST" }),

  eu: (token?: string) => request<Usuario>("/eu", token ? { token } : {}),
  salvarNome: (nome: string) => request<Usuario>("/eu", { method: "PATCH", body: { nome } }),
  excluirConta: () => request<null>("/eu", { method: "DELETE" }),
  /** Foto de perfil: o link para enviar, a confirmação e tirar. */
  comecarFotoPerfil: () => request<EnvioFotoPerfil>("/eu/foto", { method: "POST" }),
  fotoPerfilPronta: () => request<Usuario>("/eu/foto/pronta", { method: "POST" }),
  tirarFotoPerfil: () => request<Usuario>("/eu/foto", { method: "DELETE" }),

  viagens: () => request<ViagemResumo[]>("/viagens"),
  viagem: (id: string) => request<Viagem>(`/viagens/${encodeURIComponent(id)}`),
  criarViagem: (dados: NovaViagem) => request<Viagem>("/viagens", { method: "POST", body: dados }),
  editarViagem: (id: string, dados: EdicaoViagem) => request<Viagem>(`/viagens/${encodeURIComponent(id)}`, { method: "PATCH", body: dados }),
  excluirViagem: (id: string) => request<null>(`/viagens/${encodeURIComponent(id)}`, { method: "DELETE" }),
  removerMembro: (viagemId: string, usuarioId: string) =>
    request<null>(`/viagens/${encodeURIComponent(viagemId)}/membros/${encodeURIComponent(usuarioId)}`, { method: "DELETE" }),
  mudarPapel: (viagemId: string, usuarioId: string, papel: Papel) =>
    request<Viagem>(`/viagens/${encodeURIComponent(viagemId)}/membros/${encodeURIComponent(usuarioId)}/papel`, { method: "PUT", body: { papel } }),
  renovarConvite: (viagemId: string) => request<Convite>(`/viagens/${encodeURIComponent(viagemId)}/convite/renovar`, { method: "POST" }),

  previaConvite: (codigo: string) => request<PreviaConvite>(`/convites/${encodeURIComponent(codigo)}`, { token: null }),
  entrarNaViagem: (codigo: string) => request<EntradaConvite>(`/convites/${encodeURIComponent(codigo)}/entrar`, { method: "POST" }),

  roteiro: (viagemId: string) => request<Roteiro>(`/viagens/${encodeURIComponent(viagemId)}/roteiro`),
  salvarDia: (viagemId: string, data: string, dados: { titulo: string | null; aviso: string | null }) =>
    request<Omit<DiaRoteiro, "itens">>(`/viagens/${encodeURIComponent(viagemId)}/roteiro/dias/${data}`, { method: "PUT", body: dados }),
  criarItem: (viagemId: string, dados: DadosItem) => request<ItemRoteiro>(`/viagens/${encodeURIComponent(viagemId)}/roteiro`, { method: "POST", body: dados }),
  editarItem: (viagemId: string, itemId: string, dados: Partial<DadosItem>) =>
    request<ItemRoteiro>(`/viagens/${encodeURIComponent(viagemId)}/roteiro/${encodeURIComponent(itemId)}`, { method: "PATCH", body: dados }),
  excluirItem: (viagemId: string, itemId: string) =>
    request<null>(`/viagens/${encodeURIComponent(viagemId)}/roteiro/${encodeURIComponent(itemId)}`, { method: "DELETE" }),
  euVou: (viagemId: string, itemId: string, vou: boolean) =>
    request<ItemRoteiro>(`/viagens/${encodeURIComponent(viagemId)}/roteiro/${encodeURIComponent(itemId)}/eu-vou`, { method: "PUT", body: { vou } }),

  denunciar: (denuncia: NovaDenuncia) => request<{ recebida: true }>("/denuncias", { method: "POST", body: denuncia }),
  bloqueados: () => request<PessoaBloqueada[]>("/bloqueios"),
  bloquear: (usuarioId: string) => request<PessoaBloqueada>("/bloqueios", { method: "POST", body: { usuarioId } }),
  desbloquear: (usuarioId: string) => request<null>(`/bloqueios/${encodeURIComponent(usuarioId)}`, { method: "DELETE" }),

  notificacoes: (viagemId?: string) => request<ListaNotificacoes>(`/notificacoes${viagemId ? `?viagemId=${encodeURIComponent(viagemId)}` : ""}`),
  marcarLida: (id: string) => request<null>(`/notificacoes/${encodeURIComponent(id)}/lida`, { method: "POST" }),
  preferenciasNotificacoes: () => request<PreferenciasNotificacoes>("/notificacoes/preferencias"),
  notificacoesDaViagem: (viagemId: string, ligadas: boolean) => request<null>(`/notificacoes/preferencias/viagens/${encodeURIComponent(viagemId)}`, { method: "PUT", body: { ligadas } }),
  notificacoesNoCelular: (ligadas: boolean) => request<Usuario>("/eu", { method: "PATCH", body: { notificacoes: ligadas } }),
  marcarTodasLidas: (viagemId?: string) => request<null>("/notificacoes/lidas", { method: "POST", body: viagemId ? { viagemId } : {} }),

  salvarPix: (pix: ChavePix | null) => request<Usuario>("/eu", { method: "PATCH", body: { pix } }),
  grupos: (viagemId: string) => request<GrupoConsumo[]>(`${v(viagemId)}/grupos`),
  categorias: (viagemId: string) => request<string[]>(`${v(viagemId)}/categorias`),
  salvarGrupo: (viagemId: string, dados: { nome: string; membros: string[] }, grupoId?: string) =>
    request<GrupoConsumo>(`${v(viagemId)}/grupos${grupoId ? `/${encodeURIComponent(grupoId)}` : ""}`, { method: grupoId ? "PUT" : "POST", body: dados }),
  excluirGrupo: (viagemId: string, grupoId: string) => request<null>(`${v(viagemId)}/grupos/${encodeURIComponent(grupoId)}`, { method: "DELETE" }),

  contas: (viagemId: string) => request<Contas>(`${v(viagemId)}/contas`),
  despesa: (viagemId: string, despesaId: string) => request<DetalheDespesa>(`${v(viagemId)}/despesas/${encodeURIComponent(despesaId)}`),
  simularDespesa: (viagemId: string, dados: DadosDespesa) => request<Simulacao>(`${v(viagemId)}/despesas/simular`, { method: "POST", body: dados }),
  salvarDespesa: (viagemId: string, dados: DadosDespesa, despesaId?: string) =>
    request<ResumoDespesa>(`${v(viagemId)}/despesas${despesaId ? `/${encodeURIComponent(despesaId)}` : ""}`, { method: despesaId ? "PUT" : "POST", body: dados }),
  excluirDespesa: (viagemId: string, despesaId: string) => request<null>(`${v(viagemId)}/despesas/${encodeURIComponent(despesaId)}`, { method: "DELETE" }),

  acerto: (viagemId: string) => request<Acerto>(`${v(viagemId)}/acerto`),
  avisarPagamento: (viagemId: string, para: string, valor: number) => request<unknown>(`${v(viagemId)}/pagamentos`, { method: "POST", body: { para, valor } }),
  confirmarPagamento: (viagemId: string, pagamentoId: string) => request<null>(`${v(viagemId)}/pagamentos/${encodeURIComponent(pagamentoId)}/confirmar`, { method: "POST" }),
  recusarPagamento: (viagemId: string, pagamentoId: string) => request<null>(`${v(viagemId)}/pagamentos/${encodeURIComponent(pagamentoId)}/recusar`, { method: "POST" }),
  desfazerPagamento: (viagemId: string, pagamentoId: string) => request<null>(`${v(viagemId)}/pagamentos/${encodeURIComponent(pagamentoId)}`, { method: "DELETE" }),
  lembrar: (viagemId: string, de: string, para: string) => request<null>(`${v(viagemId)}/lembretes`, { method: "POST", body: { de, para } }),

  logistica: (viagemId: string) => request<Logistica>(`${v(viagemId)}/logistica`),
  salvarCarro: (viagemId: string, dados: DadosCarro & { euDirijo?: boolean }, carroId?: string) =>
    request<Logistica>(`${v(viagemId)}/carros${carroId ? `/${encodeURIComponent(carroId)}` : ""}`, { method: carroId ? "PUT" : "POST", body: dados }),
  excluirCarro: (viagemId: string, carroId: string) => request<null>(`${v(viagemId)}/carros/${encodeURIComponent(carroId)}`, { method: "DELETE" }),
  entrarNoCarro: (viagemId: string, carroId: Carro["id"], dados: { usuarioId?: string; motorista?: boolean } = {}) =>
    request<Logistica>(`${v(viagemId)}/carros/${encodeURIComponent(carroId)}/ocupantes`, { method: "POST", body: dados }),
  sairDoCarro: (viagemId: string, carroId: string, usuarioId: string) =>
    request<Logistica>(`${v(viagemId)}/carros/${encodeURIComponent(carroId)}/ocupantes/${encodeURIComponent(usuarioId)}`, { method: "DELETE" }),
  salvarTransporte: (viagemId: string, dados: DadosTransporte) => request<Logistica>(`${v(viagemId)}/transporte`, { method: "PUT", body: dados }),
  limparTransporte: (viagemId: string) => request<Logistica>(`${v(viagemId)}/transporte`, { method: "DELETE" }),

  compras: (viagemId: string) => request<ListaCompras>(`${v(viagemId)}/compras`),
  salvarItemCompra: (viagemId: string, dados: Partial<DadosItemCompra> & { comprado?: boolean }, itemId?: string) =>
    request<ListaCompras>(`${v(viagemId)}/compras${itemId ? `/${encodeURIComponent(itemId)}` : ""}`, { method: itemId ? "PATCH" : "POST", body: dados }),
  excluirItemCompra: (viagemId: string, itemId: string) => request<ListaCompras>(`${v(viagemId)}/compras/${encodeURIComponent(itemId)}`, { method: "DELETE" }),
  /** Desfaz um acerto confirmado (decisão 41): o valor volta para as contas. */
  reverterAcerto: (viagemId: string, pagamentoId: string) => request<null>(`${v(viagemId)}/pagamentos/${encodeURIComponent(pagamentoId)}/reverter`, { method: "POST" }),
  /** `consultar: false`: só tenta a página da Sefaz (grátis); a nota ainda não lida volta `409 ler_pela_pagina`. O site não usa. */
  lerNota: (viagemId: string, qrcode: string, consultar?: boolean) =>
    request<NotaFiscal>(`${v(viagemId)}/notas`, { method: "POST", body: consultar === false ? { qrcode, consultar } : { qrcode } }),
  lerPaginaNota: (viagemId: string, url: string, html: string) => request<NotaFiscal>(`${v(viagemId)}/notas/pagina`, { method: "POST", body: { url, html } }),
  nota: (viagemId: string, notaId: string) => request<NotaFiscal>(`${v(viagemId)}/notas/${encodeURIComponent(notaId)}`),
  simularNota: (viagemId: string, notaId: string, itens: ItensNota) =>
    request<SimulacaoNota>(`${v(viagemId)}/notas/${encodeURIComponent(notaId)}/simular`, { method: "POST", body: { itens } }),
  lancarNota: (viagemId: string, notaId: string, dados: DadosLancarNota) =>
    request<{ despesaId: string; nota: NotaFiscal }>(`${v(viagemId)}/notas/${encodeURIComponent(notaId)}/despesa`, { method: "POST", body: dados }),
  desafios: (viagemId: string) => request<Desafio[]>(`${v(viagemId)}/desafios`),
  premiacao: (viagemId: string) => request<Premiacao>(`${v(viagemId)}/premiacao`),
  desafio: (viagemId: string, desafioId: string) => request<Desafio>(`${v(viagemId)}/desafios/${encodeURIComponent(desafioId)}`),
  criarDesafio: (viagemId: string, dados: DadosDesafio) => request<Desafio>(`${v(viagemId)}/desafios`, { method: "POST", body: dados }),
  votar: (viagemId: string, desafioId: string, opcaoId: string) => request<Desafio>(`${v(viagemId)}/desafios/${encodeURIComponent(desafioId)}/voto`, { method: "PUT", body: { opcaoId } }),
  encerrarDesafio: (viagemId: string, desafioId: string) => request<Desafio>(`${v(viagemId)}/desafios/${encodeURIComponent(desafioId)}/encerrar`, { method: "POST" }),
  revelarDesafio: (viagemId: string, desafioId: string) => request<Desafio>(`${v(viagemId)}/desafios/${encodeURIComponent(desafioId)}/revelar`, { method: "POST" }),
  excluirDesafio: (viagemId: string, desafioId: string) => request<null>(`${v(viagemId)}/desafios/${encodeURIComponent(desafioId)}`, { method: "DELETE" }),

  fotos: (viagemId: string) => request<Galeria>(`${v(viagemId)}/fotos`),
  foto: (viagemId: string, fotoId: string) => request<Foto>(`${v(viagemId)}/fotos/${encodeURIComponent(fotoId)}`),
  /** Os links para baixar uma foto ou todas (direto do armazenamento, com o nome do arquivo). */
  linksParaBaixar: (viagemId: string, fotoId?: string) =>
    request<{ fotos: { id: string; nome: string; url: string }[] }>(`${v(viagemId)}/fotos/baixar${fotoId ? `?fotoId=${encodeURIComponent(fotoId)}` : ""}`),
  /** Começa o envio; depois o site manda os arquivos com `subirArquivo` e chama `fotoPronta`. */
  comecarFoto: (viagemId: string, dados: DadosFoto) => request<EnvioFoto>(`${v(viagemId)}/fotos`, { method: "POST", body: dados }),
  fotoPronta: (viagemId: string, fotoId: string) => request<Foto>(`${v(viagemId)}/fotos/${encodeURIComponent(fotoId)}/pronta`, { method: "POST" }),
  excluirFoto: (viagemId: string, fotoId: string) => request<null>(`${v(viagemId)}/fotos/${encodeURIComponent(fotoId)}`, { method: "DELETE" }),
  curtir: (viagemId: string, fotoId: string, curtir: boolean) => request<Foto>(`${v(viagemId)}/fotos/${encodeURIComponent(fotoId)}/curtida`, { method: curtir ? "PUT" : "DELETE" }),

  planos: () => request<Catalogo>("/planos", { token: null }),
  cobranca: () => request<Cobranca>("/eu/cobranca"),
  salvarCobranca: (dados: { cpf: string; telefone: string }) => request<null>("/eu/cobranca", { method: "PUT", body: dados }),
  /** `token`: o cartão já tokenizado na Pagar.me (lib/pagarme.ts). Número e CVV nunca vêm para a API. */
  salvarCartao: (token: string, principal?: boolean) => request<CartaoSalvo>("/eu/cartoes", { method: "POST", body: principal ? { token, principal } : { token } }),
  cartaoPrincipal: (cartaoId: string) => request<CartaoSalvo>(`/eu/cartoes/${encodeURIComponent(cartaoId)}`, { method: "PATCH", body: { principal: true } }),
  excluirCartao: (cartaoId: string) => request<null>(`/eu/cartoes/${encodeURIComponent(cartaoId)}`, { method: "DELETE" }),
  assinar: (plano: PlanoAssinatura, cartaoId?: string) => request<Assinatura>("/eu/assinatura", { method: "POST", body: { plano, cartaoId } }),
  trocarCartaoDaAssinatura: (cartaoId: string) => request<Assinatura>("/eu/assinatura/cartao", { method: "PUT", body: { cartaoId } }),
  cancelarAssinatura: () => request<Assinatura>("/eu/assinatura", { method: "DELETE" }),
  planoDaViagem: (viagemId: string) => request<PlanoViagem>(`${v(viagemId)}/plano`),
  comprarPasse: (viagemId: string, dados: { passe: Passe; metodo: "pix" | "cartao"; cartaoId?: string }) => request<CompraPasse>(`${v(viagemId)}/passes`, { method: "POST", body: dados }),
  compraPasse: (viagemId: string, compraId: string) => request<CompraPasse>(`${v(viagemId)}/passes/${encodeURIComponent(compraId)}`),

  // 2.1: destinos (busca de lugares), acomodação e locomoção.
  paises: () => request<Pais[]>("/lugares/paises"),
  sugestoesDeLugar: (p: { tipo: TipoBuscaLugar; q: string; pais?: string; estado?: string; sessao?: string }) => {
    const q = new URLSearchParams({ tipo: p.tipo, q: p.q });
    if (p.pais) q.set("pais", p.pais);
    if (p.estado) q.set("estado", p.estado);
    if (p.sessao) q.set("sessao", p.sessao);
    return request<SugestaoLugar[]>(`/lugares/sugestoes?${q}`);
  },
  acomodacoes: (viagemId: string) => request<Acomodacoes>(`${v(viagemId)}/acomodacoes`),
  criarAcomodacao: (viagemId: string, dados: DadosAcomodacao) => request<Acomodacoes>(`${v(viagemId)}/acomodacoes`, { method: "POST", body: dados }),
  editarAcomodacao: (viagemId: string, acomodacaoId: string, dados: Partial<DadosAcomodacao>) =>
    request<Acomodacoes>(`${v(viagemId)}/acomodacoes/${encodeURIComponent(acomodacaoId)}`, { method: "PATCH", body: dados }),
  excluirAcomodacao: (viagemId: string, acomodacaoId: string) => request<Acomodacoes>(`${v(viagemId)}/acomodacoes/${encodeURIComponent(acomodacaoId)}`, { method: "DELETE" }),
  semAcomodacao: (viagemId: string, semAcomodacao: boolean) => request<Acomodacoes>(`${v(viagemId)}/acomodacoes/necessidade`, { method: "PUT", body: { semAcomodacao } }),
  /** Fotos da acomodação (decisão 40): começa o envio; depois os arquivos vão para os links e chega o `pronta`. */
  comecarFotoAcomodacao: (viagemId: string, acomodacaoId: string, dados: { largura: number; altura: number; titulo: string | null }) =>
    request<EnvioFoto>(`${v(viagemId)}/acomodacoes/${encodeURIComponent(acomodacaoId)}/fotos`, { method: "POST", body: dados }),
  fotoAcomodacaoPronta: (viagemId: string, acomodacaoId: string, fotoId: string) =>
    request<Acomodacoes>(`${v(viagemId)}/acomodacoes/${encodeURIComponent(acomodacaoId)}/fotos/${encodeURIComponent(fotoId)}/pronta`, { method: "POST" }),
  editarFotoAcomodacao: (viagemId: string, acomodacaoId: string, fotoId: string, titulo: string | null) =>
    request<Acomodacoes>(`${v(viagemId)}/acomodacoes/${encodeURIComponent(acomodacaoId)}/fotos/${encodeURIComponent(fotoId)}`, { method: "PATCH", body: { titulo } }),
  excluirFotoAcomodacao: (viagemId: string, acomodacaoId: string, fotoId: string) =>
    request<Acomodacoes>(`${v(viagemId)}/acomodacoes/${encodeURIComponent(acomodacaoId)}/fotos/${encodeURIComponent(fotoId)}`, { method: "DELETE" }),
  marcarReserva: (viagemId: string, acomodacaoId: string, reservou: boolean) =>
    request<Acomodacoes>(`${v(viagemId)}/acomodacoes/${encodeURIComponent(acomodacaoId)}/reserva`, { method: "POST", body: { reservou } }),
  criarQuarto: (viagemId: string, acomodacaoId: string, dados: DadosQuarto) =>
    request<Acomodacoes>(`${v(viagemId)}/acomodacoes/${encodeURIComponent(acomodacaoId)}/quartos`, { method: "POST", body: dados }),
  editarQuarto: (viagemId: string, acomodacaoId: string, quartoId: string, dados: DadosQuarto) =>
    request<Acomodacoes>(`${v(viagemId)}/acomodacoes/${encodeURIComponent(acomodacaoId)}/quartos/${encodeURIComponent(quartoId)}`, { method: "PATCH", body: dados }),
  excluirQuarto: (viagemId: string, acomodacaoId: string, quartoId: string) =>
    request<Acomodacoes>(`${v(viagemId)}/acomodacoes/${encodeURIComponent(acomodacaoId)}/quartos/${encodeURIComponent(quartoId)}`, { method: "DELETE" }),
  ficarNoQuarto: (viagemId: string, acomodacaoId: string, quartoId: string, dentro: boolean) =>
    request<Acomodacoes>(`${v(viagemId)}/acomodacoes/${encodeURIComponent(acomodacaoId)}/quartos/${encodeURIComponent(quartoId)}/eu`, { method: "PUT", body: { dentro } }),
  marcarParcela: (viagemId: string, acomodacaoId: string, dados: { usuarioId: string; parcela: number; paga: boolean }) =>
    request<Acomodacoes>(`${v(viagemId)}/acomodacoes/${encodeURIComponent(acomodacaoId)}/pagamentos`, { method: "POST", body: dados }),
  locomocao: (viagemId: string) => request<Locomocao>(`${v(viagemId)}/locomocao`),
  definirLocomocao: (viagemId: string, dados: { modo: ModoLocomocao; meios: MeioLocomocao[] }) => request<Locomocao>(`${v(viagemId)}/locomocao`, { method: "PUT", body: dados }),
  criarTrecho: (viagemId: string, dados: DadosTrecho) => request<Locomocao>(`${v(viagemId)}/trechos`, { method: "POST", body: dados }),
  editarTrecho: (viagemId: string, trechoId: string, dados: DadosTrecho) => request<Locomocao>(`${v(viagemId)}/trechos/${encodeURIComponent(trechoId)}`, { method: "PATCH", body: dados }),
  excluirTrecho: (viagemId: string, trechoId: string) => request<Locomocao>(`${v(viagemId)}/trechos/${encodeURIComponent(trechoId)}`, { method: "DELETE" }),

  // Minhas compras e o pedido de cancelamento com reembolso (até 7 dias).
  minhasCompras: () => request<MinhasCompras>("/eu/compras"),
  pedirCancelamento: (compraId: string, motivo?: string) => request<MinhaCompra>(`/eu/compras/${encodeURIComponent(compraId)}/cancelamento`, { method: "POST", body: motivo ? { motivo } : {} }),

  // Painel administrativo (/admin): só para administradores.
  adminCancelamentos: (situacao: FiltroCancelamentos) => request<{ pendentes: number; cancelamentos: CancelamentoAdmin[] }>(`/admin/cancelamentos?situacao=${situacao}`),
  aprovarCancelamento: (id: string) => request<CancelamentoAdmin>(`/admin/cancelamentos/${encodeURIComponent(id)}/aprovar`, { method: "POST", body: {} }),
  recusarCancelamento: (id: string, resposta: string) => request<CancelamentoAdmin>(`/admin/cancelamentos/${encodeURIComponent(id)}/recusar`, { method: "POST", body: { resposta } }),
  /** A equipe cancela qualquer compra paga: estorna onde foi paga e tira o Passe da viagem. */
  cancelarAssinaturaAdmin: (id: string, motivo: string, quando: "renovacao" | "agora") =>
    request<AssinaturaAdmin>(`/admin/assinaturas/${encodeURIComponent(id)}/cancelar`, { method: "POST", body: { motivo, quando } }),
  cancelarCompraAdmin: (compraId: string, motivo: string) => request<CancelamentoAdmin>(`/admin/compras/${encodeURIComponent(compraId)}/cancelar`, { method: "POST", body: { motivo } }),
  adminPainel: () => request<PainelAdmin>("/admin/painel"),
  adminFinanceiro: (mes?: string) => request<FinanceiroAdmin>(`/admin/financeiro${mes ? `?mes=${encodeURIComponent(mes)}` : ""}`),
  adminViagens: (f: { busca?: string; filtro?: FiltroViagensAdmin; pagina?: number }) => {
    const q = new URLSearchParams();
    if (f.busca) q.set("busca", f.busca);
    if (f.filtro && f.filtro !== "todas") q.set("filtro", f.filtro);
    if (f.pagina && f.pagina > 1) q.set("pagina", String(f.pagina));
    const texto = q.toString();
    return request<ListaViagensAdmin>(`/admin/viagens${texto ? `?${texto}` : ""}`);
  },
  adminViagem: (id: string) => request<DetalheViagemAdmin>(`/admin/viagens/${encodeURIComponent(id)}`),
  adminCortesia: (id: string, dados: { passe: Passe; motivo: string }) => request<DetalheViagemAdmin>(`/admin/viagens/${encodeURIComponent(id)}/cortesia`, { method: "POST", body: dados }),
  administradores: () => request<{ administradores: Administrador[] }>("/admin/administradores"),
  adicionarAdministrador: (email: string) => request<{ id: string; nome: string | null; email: string }>("/admin/administradores", { method: "POST", body: { email } }),
  integracoes: () => request<{ integracoes: Integracao[] }>("/admin/integracoes"),
  salvarIntegracao: (servico: ServicoIntegracao, opcoes: { id: string; ativa: boolean }[]) =>
    request<Integracao>(`/admin/integracoes/${encodeURIComponent(servico)}`, { method: "PUT", body: { opcoes } }),
  tirarAdministrador: (usuarioId: string) => request<null>(`/admin/administradores/${encodeURIComponent(usuarioId)}`, { method: "DELETE" }),

  // 2.1: quem não tem conta (fantasma), o cofrinho, os parceiros de viagem e a lista por planilha.
  criarFantasma: (viagemId: string, dados: DadosFantasma) => request<Viagem>(`${v(viagemId)}/fantasmas`, { method: "POST", body: dados }),
  editarFantasma: (viagemId: string, usuarioId: string, dados: DadosFantasma) =>
    request<Viagem>(`${v(viagemId)}/fantasmas/${encodeURIComponent(usuarioId)}`, { method: "PATCH", body: dados }),
  juntarFantasma: (viagemId: string, fantasmaId: string, usuarioId: string) =>
    request<Viagem>(`${v(viagemId)}/fantasmas/${encodeURIComponent(fantasmaId)}/juntar`, { method: "POST", body: { usuarioId } }),
  registrarPix: (viagemId: string, dados: { de: string; para: string; valor: number }) => request<unknown>(`${v(viagemId)}/pagamentos/registrar`, { method: "POST", body: dados }),
  cofrinho: (viagemId: string) => request<Cofrinho>(`${v(viagemId)}/cofrinho`),
  salvarCofrinho: (viagemId: string, aportes: { usuarioId: string; valor: number }[]) => request<Cofrinho>(`${v(viagemId)}/cofrinho`, { method: "PUT", body: { aportes } }),
  devolverDoCofrinho: (viagemId: string, para: string, valor: number) => request<Cofrinho>(`${v(viagemId)}/cofrinho/devolucoes`, { method: "POST", body: { para, valor } }),
  parceiros: () => request<Parceiro[]>("/eu/parceiros"),
  adicionarParceiro: (dados: { nome?: string; email?: string }) => request<Parceiro>("/eu/parceiros", { method: "POST", body: dados }),
  tirarParceiro: (id: string) => request<null>(`/eu/parceiros/${encodeURIComponent(id)}`, { method: "DELETE" }),
  formatoPlanilha: (viagemId: string) => request<FormatoPlanilha>(`${v(viagemId)}/compras/planilha`),
  /** `arquivo`: o .xlsx em base64. Se uma linha estiver errada, nada entra. */
  importarLista: (viagemId: string, arquivo: string) => request<ListaCompras & { importados: number }>(`${v(viagemId)}/compras/importar`, { method: "POST", body: { arquivo } }),
};

/**
 * Manda um arquivo direto para o armazenamento das fotos (1.7), pelo link assinado que a API
 * deu. Não leva o token da sessão: quem autoriza é o próprio link.
 */
export async function subirArquivo(url: string, arquivo: Blob, tipo: string): Promise<void> {
  let resposta: Response;
  try {
    resposta = await fetch(url, { method: "PUT", headers: { "Content-Type": tipo }, body: arquivo });
  } catch {
    throw new ApiError(0, "Sem conexão. A foto não subiu; tente de novo.", "sem_conexao");
  }
  if (!resposta.ok) throw new ApiError(resposta.status, "A foto não subiu. Tente de novo.", "envio_falhou");
}
