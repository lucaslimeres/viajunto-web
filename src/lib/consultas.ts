// Igual ao viajunto-mobile (src/lib/consultas.ts).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, baixar } from "./api";
import type { DadosQuarto, Cofrinho, DadosFantasma, Viagem, FiltroCancelamentos, Papel, ServicoIntegracao, Acomodacoes, DadosAcomodacao, DadosTrecho, EdicaoViagem, Locomocao, MeioLocomocao, ModoLocomocao, TipoBuscaLugar, FiltroViagensAdmin, NovaViagem, CompraPasse, Passe, PlanoAssinatura, DadosDesafio, Desafio, Foto, Galeria, ChavePix, DadosCarro, DadosDespesa, DadosItemCompra, DadosLancarNota, DadosTransporte, ItensNota, NotaFiscal, ListaCompras, Logistica, DadosItem, ItemRoteiro, NovaDenuncia, Roteiro } from "./tipos";

export const chaves = {
  viagens: ["viagens"] as const,
  viagem: (id: string) => ["viagens", id] as const,
  convite: (codigo: string) => ["convite", codigo] as const,
  bloqueados: ["bloqueados"] as const,
  roteiro: (id: string) => ["viagens", id, "roteiro"] as const,
  contas: (id: string) => ["viagens", id, "contas"] as const,
  categorias: (id: string) => ["viagens", id, "contas", "categorias"] as const,
  acerto: (id: string) => ["viagens", id, "acerto"] as const,
  despesa: (id: string, despesaId: string) => ["viagens", id, "despesas", despesaId] as const,
  grupos: (id: string) => ["viagens", id, "grupos"] as const,
  logistica: (id: string) => ["viagens", id, "logistica"] as const,
  compras: (id: string) => ["viagens", id, "compras"] as const,
  nota: (id: string, notaId: string) => ["viagens", id, "notas", notaId] as const,
  desafios: (id: string) => ["viagens", id, "desafios"] as const,
  desafio: (id: string, desafioId: string) => ["viagens", id, "desafios", desafioId] as const,
  premiacao: (id: string) => ["viagens", id, "premiacao"] as const,
  fotos: (id: string) => ["viagens", id, "fotos"] as const,
  foto: (id: string, fotoId: string) => ["viagens", id, "fotos", fotoId] as const,
  planos: ["planos"] as const,
  cobranca: ["cobranca"] as const,
  plano: (id: string) => ["viagens", id, "plano"] as const,
  compra: (id: string, compraId: string) => ["viagens", id, "passes", compraId] as const,
  paises: ["paises"] as const,
  lugares: (p: object) => ["lugares", p] as const,
  acomodacoes: (id: string) => ["viagens", id, "acomodacoes"] as const,
  locomocao: (id: string) => ["viagens", id, "locomocao"] as const,
  cofrinho: (id: string) => ["viagens", id, "contas", "cofrinho"] as const,
  planilha: (id: string) => ["viagens", id, "compras", "planilha"] as const,
  parceiros: ["parceiros"] as const,
  notificacoes: (viagemId?: string) => (viagemId ? (["notificacoes", viagemId] as const) : (["notificacoes"] as const)),
};

export const useViagens = () => useQuery({ queryKey: chaves.viagens, queryFn: api.viagens });

export const useViagem = (id: string) => useQuery({ queryKey: chaves.viagem(id), queryFn: () => api.viagem(id) });
/** A foto de perfil de cada pessoa da viagem, pelo id (vem na lista de membros). */
export function useFotosDaGalera(id: string) {
  const { data } = useViagem(id);
  return (usuarioId: string | null | undefined) => data?.membros.find((m) => m.id === usuarioId)?.foto ?? null;
}

export const usePreviaConvite = (codigo: string | null) =>
  useQuery({ queryKey: chaves.convite(codigo ?? ""), queryFn: () => api.previaConvite(codigo!), enabled: !!codigo, retry: false });

/** Depois de qualquer mudança numa viagem, a lista e o detalhe são buscados de novo. */
/** Entrou, saiu ou mudou de viagem: a lista, o sino geral e as preferências por viagem mudam junto. */
function useInvalidarViagens() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: chaves.viagens }),
      qc.invalidateQueries({ queryKey: ["notificacoes"] }),
      qc.invalidateQueries({ queryKey: ["notificacoes-preferencias"] }),
    ]);
}

export function useCriarViagem() {
  const invalidar = useInvalidarViagens();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dados: NovaViagem) => api.criarViagem(dados),
    onSuccess: (v) => {
      qc.setQueryData(chaves.viagem(v.id), v);
      void invalidar();
    },
  });
}

export function useEditarViagem(id: string) {
  const invalidar = useInvalidarViagens();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dados: EdicaoViagem) => api.editarViagem(id, dados),
    onSuccess: (v) => {
      qc.setQueryData(chaves.viagem(id), v);
      void invalidar();
    },
  });
}

export function useExcluirViagem(id: string) {
  const invalidar = useInvalidarViagens();
  return useMutation({ mutationFn: () => api.excluirViagem(id), onSuccess: () => void invalidar() });
}

export function useRemoverMembro(viagemId: string) {
  const invalidar = useInvalidarViagens();
  return useMutation({ mutationFn: (usuarioId: string) => api.removerMembro(viagemId, usuarioId), onSuccess: () => void invalidar() });
}

/** Faz alguém organizador ou volta para a galera (só o organizador principal). */
export function useMudarPapel(viagemId: string) {
  const invalidar = useInvalidarViagens();
  return useMutation({ mutationFn: ({ usuarioId, papel }: { usuarioId: string; papel: Papel }) => api.mudarPapel(viagemId, usuarioId, papel), onSuccess: () => void invalidar() });
}

export function useRenovarConvite(viagemId: string) {
  const invalidar = useInvalidarViagens();
  return useMutation({ mutationFn: () => api.renovarConvite(viagemId), onSuccess: () => void invalidar() });
}

export function useEntrarNaViagem() {
  const invalidar = useInvalidarViagens();
  return useMutation({ mutationFn: (codigo: string) => api.entrarNaViagem(codigo), onSuccess: () => void invalidar() });
}

export const useBloqueados = () => useQuery({ queryKey: chaves.bloqueados, queryFn: api.bloqueados });

export function useDenunciar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (denuncia: NovaDenuncia) => api.denunciar(denuncia),
    // A foto denunciada some da galeria e das provas de quem denunciou.
    onSuccess: (_r, d) => (d.alvo === "foto" && d.viagemId ? qc.invalidateQueries({ queryKey: ["viagens", d.viagemId] }) : undefined),
  });
}

/** Bloquear e desbloquear mudam a lista de bloqueados e as viagens (nome escondido, pessoa removida). */
function useInvalidarBloqueios() {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: chaves.bloqueados }), qc.invalidateQueries({ queryKey: chaves.viagens })]);
}

export function useBloquear() {
  const invalidar = useInvalidarBloqueios();
  return useMutation({ mutationFn: (usuarioId: string) => api.bloquear(usuarioId), onSuccess: () => void invalidar() });
}

export function useDesbloquear() {
  const invalidar = useInvalidarBloqueios();
  return useMutation({ mutationFn: (usuarioId: string) => api.desbloquear(usuarioId), onSuccess: () => void invalidar() });
}

// --- 1.1: roteiro ---

export const useRoteiro = (viagemId: string) => useQuery({ queryKey: chaves.roteiro(viagemId), queryFn: () => api.roteiro(viagemId) });

/** Qualquer mudança no roteiro busca o roteiro de novo (a ordem e os dias vêm da API). */
function useInvalidarRoteiro(viagemId: string) {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: chaves.roteiro(viagemId) });
}

export function useSalvarDia(viagemId: string) {
  const invalidar = useInvalidarRoteiro(viagemId);
  return useMutation({
    mutationFn: ({ data, ...dados }: { data: string; titulo: string | null; aviso: string | null }) => api.salvarDia(viagemId, data, dados),
    onSuccess: () => void invalidar(),
  });
}

export function useSalvarItem(viagemId: string, itemId?: string) {
  const invalidar = useInvalidarRoteiro(viagemId);
  return useMutation({
    mutationFn: (dados: DadosItem) => (itemId ? api.editarItem(viagemId, itemId, dados) : api.criarItem(viagemId, dados)),
    onSuccess: () => void invalidar(),
  });
}

export function useExcluirItem(viagemId: string) {
  const invalidar = useInvalidarRoteiro(viagemId);
  return useMutation({ mutationFn: (itemId: string) => api.excluirItem(viagemId, itemId), onSuccess: () => void invalidar() });
}

/** "Eu vou": troca o programa no roteiro guardado com o que a API devolveu (contagem incluída). */
export function useEuVou(viagemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, vou }: { itemId: string; vou: boolean }) => api.euVou(viagemId, itemId, vou),
    onSuccess: (novo: ItemRoteiro) =>
      qc.setQueryData<Roteiro>(chaves.roteiro(viagemId), (r) =>
        r ? { dias: r.dias.map((d) => ({ ...d, itens: d.itens.map((i) => (i.id === novo.id ? novo : i)) })) } : r,
      ),
  });
}

/** Lista de notificações (de uma viagem, com `viagemId`). Atualiza sozinha a cada minuto com o app aberto. */
export const useNotificacoes = (viagemId?: string) =>
  useQuery({ queryKey: chaves.notificacoes(viagemId), queryFn: () => api.notificacoes(viagemId), refetchInterval: 60_000 });

export function useMarcarLida() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => api.marcarLida(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["notificacoes"] }) });
}

export function useMarcarTodasLidas(viagemId?: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: () => api.marcarTodasLidas(viagemId), onSuccess: () => qc.invalidateQueries({ queryKey: ["notificacoes"] }) });
}

// --- 1.3: despesas e acerto ---

export const useContas = (viagemId: string) => useQuery({ queryKey: chaves.contas(viagemId), queryFn: () => api.contas(viagemId) });
export const useAcerto = (viagemId: string) => useQuery({ queryKey: chaves.acerto(viagemId), queryFn: () => api.acerto(viagemId) });
/** As categorias da viagem (o "Outros" com nome). Fica dentro das contas: lançar uma despesa atualiza. */
export const useCategorias = (viagemId: string) => useQuery({ queryKey: chaves.categorias(viagemId), queryFn: () => api.categorias(viagemId) });
export const useGrupos = (viagemId: string) => useQuery({ queryKey: chaves.grupos(viagemId), queryFn: () => api.grupos(viagemId) });
export const useDespesa = (viagemId: string, despesaId?: string) =>
  useQuery({ queryKey: chaves.despesa(viagemId, despesaId ?? ""), queryFn: () => api.despesa(viagemId, despesaId!), enabled: !!despesaId });

/** Como a despesa fica dividida, calculado pela API (a tela mostra "R$ 12,00 cada"). Sem dados válidos, não pergunta. */
export const useSimulacao = (viagemId: string, dados: DadosDespesa | null) =>
  useQuery({ queryKey: ["viagens", viagemId, "simulacao", dados], queryFn: () => api.simularDespesa(viagemId, dados!), enabled: !!dados, retry: false, placeholderData: (anterior) => anterior });

/** Depois de mexer em dinheiro, contas, acerto, despesas e notificações são buscadas de novo. */
function useInvalidarContas(viagemId: string) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: chaves.contas(viagemId) }),
      qc.invalidateQueries({ queryKey: chaves.acerto(viagemId) }),
      qc.invalidateQueries({ queryKey: ["viagens", viagemId, "despesas"] }),
      qc.invalidateQueries({ queryKey: ["notificacoes"] }),
    ]);
}

export function useSalvarDespesa(viagemId: string, despesaId?: string) {
  const invalidar = useInvalidarContas(viagemId);
  return useMutation({ mutationFn: (dados: DadosDespesa) => api.salvarDespesa(viagemId, dados, despesaId), onSuccess: invalidar });
}

export function useExcluirDespesa(viagemId: string) {
  const invalidar = useInvalidarContas(viagemId);
  return useMutation({ mutationFn: (despesaId: string) => api.excluirDespesa(viagemId, despesaId), onSuccess: invalidar });
}

export function useSalvarGrupo(viagemId: string, grupoId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dados: { nome: string; membros: string[] }) => api.salvarGrupo(viagemId, dados, grupoId),
    onSuccess: () => qc.invalidateQueries({ queryKey: chaves.grupos(viagemId) }),
  });
}

export function useExcluirGrupo(viagemId: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (grupoId: string) => api.excluirGrupo(viagemId, grupoId), onSuccess: () => qc.invalidateQueries({ queryKey: chaves.grupos(viagemId) }) });
}

/** "Já paguei", confirmar, recusar e desfazer o aviso do Pix. */
export function usePagamento(viagemId: string) {
  const invalidar = useInvalidarContas(viagemId);
  const opcoes = { onSuccess: invalidar };
  return {
    avisar: useMutation({ mutationFn: ({ para, valor }: { para: string; valor: number }) => api.avisarPagamento(viagemId, para, valor), ...opcoes }),
    confirmar: useMutation({ mutationFn: (pagamentoId: string) => api.confirmarPagamento(viagemId, pagamentoId), ...opcoes }),
    recusar: useMutation({ mutationFn: (pagamentoId: string) => api.recusarPagamento(viagemId, pagamentoId), ...opcoes }),
    desfazer: useMutation({ mutationFn: (pagamentoId: string) => api.desfazerPagamento(viagemId, pagamentoId), ...opcoes }),
    /** Desfaz um acerto já confirmado (decisão 41). */
    reverter: useMutation({ mutationFn: (pagamentoId: string) => api.reverterAcerto(viagemId, pagamentoId), ...opcoes }),
  };
}

export const useLembrar = (viagemId: string) => useMutation({ mutationFn: ({ de, para }: { de: string; para: string }) => api.lembrar(viagemId, de, para) });

export const useSalvarPix = () => useMutation({ mutationFn: (pix: ChavePix | null) => api.salvarPix(pix) });

// --- 1.4: carros, passagens e lista de compras ---

export const useLogistica = (viagemId: string) => useQuery({ queryKey: chaves.logistica(viagemId), queryFn: () => api.logistica(viagemId) });
export const useCompras = (viagemId: string) => useQuery({ queryKey: chaves.compras(viagemId), queryFn: () => api.compras(viagemId) });

/** Toda mudança nos carros devolve a logística inteira: a tela usa a resposta direto. */
function useMudarLogistica<V>(viagemId: string, fn: (v: V) => Promise<Logistica | null>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (nova) => {
      if (nova) qc.setQueryData(chaves.logistica(viagemId), nova);
      else void qc.invalidateQueries({ queryKey: chaves.logistica(viagemId) });
    },
  });
}

export const useSalvarCarro = (viagemId: string, carroId?: string) =>
  useMudarLogistica(viagemId, (dados: DadosCarro & { euDirijo?: boolean }) => api.salvarCarro(viagemId, dados, carroId));
export const useExcluirCarro = (viagemId: string) => useMudarLogistica(viagemId, (carroId: string) => api.excluirCarro(viagemId, carroId));
export const useEntrarNoCarro = (viagemId: string) =>
  useMudarLogistica(viagemId, ({ carroId, ...dados }: { carroId: string; usuarioId?: string; motorista?: boolean }) => api.entrarNoCarro(viagemId, carroId, dados));
export const useSairDoCarro = (viagemId: string) =>
  useMudarLogistica(viagemId, ({ carroId, usuarioId }: { carroId: string; usuarioId: string }) => api.sairDoCarro(viagemId, carroId, usuarioId));
export const useSalvarTransporte = (viagemId: string) =>
  useMudarLogistica(viagemId, (dados: DadosTransporte | null) => (dados ? api.salvarTransporte(viagemId, dados) : api.limparTransporte(viagemId)));

/** Toda mudança na lista devolve a lista inteira. */
function useMudarCompras<V>(viagemId: string, fn: (v: V) => Promise<ListaCompras>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: (nova) => qc.setQueryData(chaves.compras(viagemId), nova) });
}

export const useSalvarItemCompra = (viagemId: string, itemId?: string) =>
  useMudarCompras(viagemId, (dados: DadosItemCompra) => api.salvarItemCompra(viagemId, dados, itemId));
export const useMarcarComprado = (viagemId: string) =>
  useMudarCompras(viagemId, ({ itemId, comprado }: { itemId: string; comprado: boolean }) => api.salvarItemCompra(viagemId, { comprado }, itemId));
export const useExcluirItemCompra = (viagemId: string) => useMudarCompras(viagemId, (itemId: string) => api.excluirItemCompra(viagemId, itemId));

// --- 1.5: nota fiscal ---

export const useNota = (viagemId: string, notaId: string) => useQuery({ queryKey: chaves.nota(viagemId, notaId), queryFn: () => api.nota(viagemId, notaId) });

/** "Sua parte" enquanto a pessoa escolhe para quem vai cada item. A conta é da API. */
export const useSimulacaoNota = (viagemId: string, notaId: string, itens: ItensNota | null) =>
  useQuery({
    queryKey: ["viagens", viagemId, "notas", notaId, "simulacao", itens],
    queryFn: () => api.simularNota(viagemId, notaId, itens!),
    enabled: !!itens,
    retry: false,
    placeholderData: (anterior) => anterior,
  });

/**
 * Ler a nota: pelo QR Code ou chave (`qrcode`; com `consultar: false`, sem pagar a consulta), ou
 * pela página da Sefaz que o celular abriu (`url` + `html`).
 */
export function useLerNota(viagemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dados: { qrcode: string; consultar?: boolean } | { url: string; html: string }) =>
      "qrcode" in dados ? api.lerNota(viagemId, dados.qrcode, dados.consultar) : api.lerPaginaNota(viagemId, dados.url, dados.html),
    onSuccess: (nota: NotaFiscal) => qc.setQueryData(chaves.nota(viagemId, nota.id), nota),
  });
}

export function useLancarNota(viagemId: string, notaId: string) {
  const qc = useQueryClient();
  const invalidar = useInvalidarContas(viagemId);
  return useMutation({
    mutationFn: (dados: DadosLancarNota) => api.lancarNota(viagemId, notaId, dados),
    onSuccess: (r) => {
      qc.setQueryData(chaves.nota(viagemId, notaId), r.nota);
      return invalidar();
    },
  });
}

// --- 1.6: desafios e votações ---

/** Enquanto alguma está encerrada e esperando a revelação, a lista se atualiza sozinha. */
export const ATUALIZAR_MS = 5_000;

export const useDesafios = (viagemId: string) =>
  useQuery({
    queryKey: chaves.desafios(viagemId),
    queryFn: () => api.desafios(viagemId),
    refetchInterval: (q) => (q.state.data?.some((d) => d.status !== "revelada") ? ATUALIZAR_MS : false),
  });

/** Aberta ou esperando a revelação, a tela busca de novo a cada 5 s: quando alguém revela, todo mundo vê junto. */
export const useDesafio = (viagemId: string, desafioId: string) =>
  useQuery({
    queryKey: chaves.desafio(viagemId, desafioId),
    queryFn: () => api.desafio(viagemId, desafioId),
    refetchInterval: (q) => (q.state.data && q.state.data.status !== "revelada" ? ATUALIZAR_MS : false),
  });

/** Toda mudança devolve o desafio inteiro: guarda e atualiza a lista. */
function useMudarDesafio<V>(viagemId: string, fn: (v: V) => Promise<Desafio>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (d) => {
      qc.setQueryData(chaves.desafio(viagemId, d.id), d);
      return qc.invalidateQueries({ queryKey: chaves.desafios(viagemId), exact: true });
    },
  });
}

export const useCriarDesafio = (viagemId: string) => useMudarDesafio(viagemId, (dados: DadosDesafio) => api.criarDesafio(viagemId, dados));
export const useVotar = (viagemId: string) => useMudarDesafio(viagemId, ({ desafioId, opcaoId }: { desafioId: string; opcaoId: string }) => api.votar(viagemId, desafioId, opcaoId));
export const useEncerrarDesafio = (viagemId: string) => useMudarDesafio(viagemId, (desafioId: string) => api.encerrarDesafio(viagemId, desafioId));
export const useRevelarDesafio = (viagemId: string) => useMudarDesafio(viagemId, (desafioId: string) => api.revelarDesafio(viagemId, desafioId));

export function useExcluirDesafio(viagemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (desafioId: string) => api.excluirDesafio(viagemId, desafioId),
    onSuccess: (_r, desafioId) => {
      qc.removeQueries({ queryKey: chaves.desafio(viagemId, desafioId) });
      return qc.invalidateQueries({ queryKey: chaves.desafios(viagemId), exact: true });
    },
  });
}

// --- 1.7: galeria ---

/** A galeria. Os links das fotos valem algumas horas: busca de novo depois de 1 hora. */
export const useFotos = (viagemId: string) => useQuery({ queryKey: chaves.fotos(viagemId), queryFn: () => api.fotos(viagemId), staleTime: 60_000 });

export function useFoto(viagemId: string, fotoId: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: chaves.foto(viagemId, fotoId),
    queryFn: () => api.foto(viagemId, fotoId),
    initialData: () => qc.getQueryData<Galeria>(chaves.fotos(viagemId))?.fotos.find((f) => f.id === fotoId),
  });
}

/** Foto mudou (curtida) ou chegou: guarda, troca na galeria e atualiza as provas. */
export function useGuardarFoto(viagemId: string) {
  const qc = useQueryClient();
  return (foto: Foto, nova = false) => {
    qc.setQueryData(chaves.foto(viagemId, foto.id), foto);
    if (nova) void qc.invalidateQueries({ queryKey: chaves.fotos(viagemId), exact: true });
    else qc.setQueryData<Galeria>(chaves.fotos(viagemId), (g) => (g ? { ...g, fotos: g.fotos.map((f) => (f.id === foto.id ? foto : f)) } : g));
    if (foto.desafio) void qc.invalidateQueries({ queryKey: chaves.desafio(viagemId, foto.desafio.id) });
  };
}

export function useCurtir(viagemId: string) {
  const guardar = useGuardarFoto(viagemId);
  return useMutation({ mutationFn: ({ fotoId, curtir }: { fotoId: string; curtir: boolean }) => api.curtir(viagemId, fotoId, curtir), onSuccess: (f) => guardar(f) });
}

export function useExcluirFoto(viagemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (fotoId: string) => api.excluirFoto(viagemId, fotoId),
    onSuccess: (_r, fotoId) => {
      qc.removeQueries({ queryKey: chaves.foto(viagemId, fotoId) });
      return Promise.all([qc.invalidateQueries({ queryKey: chaves.fotos(viagemId), exact: true }), qc.invalidateQueries({ queryKey: chaves.desafios(viagemId) })]);
    },
  });
}

// --- Premiação (1.9) ---

/** O álbum de figurinhas da viagem. A API monta a partir dos resultados; o site só mostra. */
export const usePremiacao = (viagemId: string) => useQuery({ queryKey: chaves.premiacao(viagemId), queryFn: () => api.premiacao(viagemId) });

/** O PNG do card para os stories (a imagem precisa do token, então vem por fetch). */
export const useCard = (caminho: string | null) => useQuery({ queryKey: ["card", caminho], queryFn: () => baixar(caminho!), enabled: !!caminho, staleTime: 5 * 60_000, retry: false });

// --- Planos e pagamento (2.0) ---

export const usePlanos = () => useQuery({ queryKey: chaves.planos, queryFn: api.planos, staleTime: 5 * 60_000 });
export const useCobranca = () => useQuery({ queryKey: chaves.cobranca, queryFn: api.cobranca });
export const usePlanoDaViagem = (viagemId: string) => useQuery({ queryKey: chaves.plano(viagemId), queryFn: () => api.planoDaViagem(viagemId) });

/** Mexeu em cartão, cobrança ou Assinatura: busca a cobrança de novo (e as viagens, que a Assinatura libera). */
function useMudarCobranca<T, R>(fn: (dados: T) => Promise<R>, viagens = false) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: chaves.cobranca }), viagens ? qc.invalidateQueries({ queryKey: chaves.viagens }) : null]),
  });
}

export const useSalvarCobranca = () => useMudarCobranca((dados: { cpf: string; telefone: string }) => api.salvarCobranca(dados));
export const useSalvarCartao = () => useMudarCobranca(({ token, principal }: { token: string; principal?: boolean }) => api.salvarCartao(token, principal));
export const useCartaoPrincipal = () => useMudarCobranca((cartaoId: string) => api.cartaoPrincipal(cartaoId));
export const useExcluirCartao = () => useMudarCobranca((cartaoId: string) => api.excluirCartao(cartaoId));
export const useAssinar = () => useMudarCobranca(({ plano, cartaoId }: { plano: PlanoAssinatura; cartaoId?: string }) => api.assinar(plano, cartaoId), true);
export const useTrocarCartaoDaAssinatura = () => useMudarCobranca((cartaoId: string) => api.trocarCartaoDaAssinatura(cartaoId));
export const useCancelarAssinatura = () => useMudarCobranca(() => api.cancelarAssinatura(), true);

/** Pagou: o plano, a viagem e os avisos mudam. */
function usePassePago(viagemId: string) {
  const qc = useQueryClient();
  return (c: CompraPasse) => {
    if (c.situacao !== "paga") return qc.invalidateQueries({ queryKey: chaves.plano(viagemId) });
    return Promise.all([qc.invalidateQueries({ queryKey: chaves.plano(viagemId) }), qc.invalidateQueries({ queryKey: chaves.viagem(viagemId), exact: true }), qc.invalidateQueries({ queryKey: chaves.notificacoes() })]);
  };
}

export function useComprarPasse(viagemId: string) {
  const pago = usePassePago(viagemId);
  return useMutation({ mutationFn: (dados: { passe: Passe; metodo: "pix" | "cartao"; cartaoId?: string }) => api.comprarPasse(viagemId, dados), onSuccess: pago });
}

/** Enquanto o Pix não cai, pergunta à API a cada `intervalo` (a API confere na Pagar.me). */
export function useCompraPasse(viagemId: string, compraId: string | null, intervalo: number) {
  const pago = usePassePago(viagemId);
  return useQuery({
    queryKey: chaves.compra(viagemId, compraId ?? ""),
    enabled: !!compraId,
    queryFn: async () => {
      const c = await api.compraPasse(viagemId, compraId!);
      if (c.situacao !== "aguardando") await pago(c);
      return c;
    },
    refetchInterval: (q) => (q.state.data && q.state.data.situacao !== "aguardando" ? false : intervalo),
  });
}

// --- Painel administrativo (/admin) ---------------------------------------------------------

const ADMIN = ["admin"] as const;

/** Quem sou eu, direto da API: o login e o PATCH de /eu não trazem o `admin`. */
export const useEuAdmin = (ligado = true) => useQuery({ queryKey: [...ADMIN, "eu"], queryFn: () => api.eu(), enabled: ligado, staleTime: 60_000 });
export const usePainelAdmin = () => useQuery({ queryKey: [...ADMIN, "painel"], queryFn: api.adminPainel });
export const useFinanceiroAdmin = (mes?: string) => useQuery({ queryKey: [...ADMIN, "financeiro", mes ?? "atual"], queryFn: () => api.adminFinanceiro(mes) });
export const useViagensAdmin = (f: { busca?: string; filtro?: FiltroViagensAdmin; pagina?: number }) =>
  useQuery({ queryKey: [...ADMIN, "viagens", f], queryFn: () => api.adminViagens(f), placeholderData: (antes) => antes });
export const useViagemAdmin = (id: string) => useQuery({ queryKey: [...ADMIN, "viagem", id], queryFn: () => api.adminViagem(id) });
export function useCortesia(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dados: { passe: Passe; motivo: string }) => api.adminCortesia(id, dados),
    onSuccess: (d) => {
      qc.setQueryData([...ADMIN, "viagem", id], d);
      void qc.invalidateQueries({ queryKey: ADMIN });
    },
  });
}
export const useAdministradores = () => useQuery({ queryKey: [...ADMIN, "administradores"], queryFn: api.administradores });
function useMudarAdministradores<T, R>(fn: (dado: T) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: [...ADMIN, "administradores"] }) });
}
export const useAdicionarAdministrador = () => useMudarAdministradores((email: string) => api.adicionarAdministrador(email));
export const useTirarAdministrador = () => useMudarAdministradores((usuarioId: string) => api.tirarAdministrador(usuarioId));
export const useIntegracoes = () => useQuery({ queryKey: [...ADMIN, "integracoes"], queryFn: api.integracoes });
export function useSalvarIntegracao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ servico, opcoes }: { servico: ServicoIntegracao; opcoes: { id: string; ativa: boolean }[] }) => api.salvarIntegracao(servico, opcoes),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...ADMIN, "integracoes"] }),
  });
}

// --- 2.1: destinos, acomodação e locomoção ---

/** A lista de países não muda: busca uma vez por sessão. */
export const usePaises = () => useQuery({ queryKey: chaves.paises, queryFn: api.paises, staleTime: Infinity });

/** Sugestões do campo inteligente. Quem chama espera a pessoa parar de digitar. */
export const useSugestoesDeLugar = (p: { tipo: TipoBuscaLugar; q: string; pais?: string; estado?: string; sessao?: string }) =>
  useQuery({
    queryKey: chaves.lugares({ tipo: p.tipo, q: p.q, pais: p.pais, estado: p.estado }),
    queryFn: () => api.sugestoesDeLugar(p),
    enabled: p.q.trim().length >= 2 && (p.tipo === "endereco" || !!p.pais),
    staleTime: 5 * 60_000,
    retry: false,
  });

export const useAcomodacoes = (viagemId: string) => useQuery({ queryKey: chaves.acomodacoes(viagemId), queryFn: () => api.acomodacoes(viagemId) });

/** Toda mudança na acomodação devolve a lista nova, e a viagem (pendências) é buscada de novo. */
function useMudarAcomodacoes<T>(viagemId: string, fn: (dados: T) => Promise<Acomodacoes>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (a) => {
      qc.setQueryData(chaves.acomodacoes(viagemId), a);
      void qc.invalidateQueries({ queryKey: chaves.viagem(viagemId), exact: true });
    },
  });
}

export const useSalvarAcomodacao = (viagemId: string) =>
  useMudarAcomodacoes(viagemId, ({ acomodacaoId, dados }: { acomodacaoId?: string; dados: DadosAcomodacao }) =>
    acomodacaoId ? api.editarAcomodacao(viagemId, acomodacaoId, dados) : api.criarAcomodacao(viagemId, dados),
  );
export const useExcluirAcomodacao = (viagemId: string) => useMudarAcomodacoes(viagemId, (acomodacaoId: string) => api.excluirAcomodacao(viagemId, acomodacaoId));
export const useSemAcomodacao = (viagemId: string) => useMudarAcomodacoes(viagemId, (sem: boolean) => api.semAcomodacao(viagemId, sem));
export const useMarcarReserva = (viagemId: string) =>
  useMudarAcomodacoes(viagemId, ({ acomodacaoId, reservou }: { acomodacaoId: string; reservou: boolean }) => api.marcarReserva(viagemId, acomodacaoId, reservou));
export const useEditarFotoAcomodacao = (viagemId: string) =>
  useMudarAcomodacoes(viagemId, ({ acomodacaoId, fotoId, titulo }: { acomodacaoId: string; fotoId: string; titulo: string | null }) => api.editarFotoAcomodacao(viagemId, acomodacaoId, fotoId, titulo));
export const useExcluirFotoAcomodacao = (viagemId: string) =>
  useMudarAcomodacoes(viagemId, ({ acomodacaoId, fotoId }: { acomodacaoId: string; fotoId: string }) => api.excluirFotoAcomodacao(viagemId, acomodacaoId, fotoId));
/** Depois de enviar as fotos da acomodação: guarda o que a API devolveu no último `pronta`. */
export function useGuardarAcomodacoes(viagemId: string) {
  const qc = useQueryClient();
  return (a: Acomodacoes) => qc.setQueryData(chaves.acomodacoes(viagemId), a);
}
/** Quartos (decisão 45): criar, mudar, apagar e se colocar num. */
export const useSalvarQuarto = (viagemId: string) =>
  useMudarAcomodacoes(viagemId, ({ acomodacaoId, quartoId, dados }: { acomodacaoId: string; quartoId?: string; dados: DadosQuarto }) =>
    quartoId ? api.editarQuarto(viagemId, acomodacaoId, quartoId, dados) : api.criarQuarto(viagemId, acomodacaoId, dados),
  );
export const useExcluirQuarto = (viagemId: string) =>
  useMudarAcomodacoes(viagemId, ({ acomodacaoId, quartoId }: { acomodacaoId: string; quartoId: string }) => api.excluirQuarto(viagemId, acomodacaoId, quartoId));
export const useFicarNoQuarto = (viagemId: string) =>
  useMudarAcomodacoes(viagemId, ({ acomodacaoId, quartoId, dentro }: { acomodacaoId: string; quartoId: string; dentro: boolean }) => api.ficarNoQuarto(viagemId, acomodacaoId, quartoId, dentro));
export const useMarcarParcela = (viagemId: string) =>
  useMudarAcomodacoes(viagemId, ({ acomodacaoId, ...dados }: { acomodacaoId: string; usuarioId: string; parcela: number; paga: boolean }) => api.marcarParcela(viagemId, acomodacaoId, dados));

export const useLocomocao = (viagemId: string) => useQuery({ queryKey: chaves.locomocao(viagemId), queryFn: () => api.locomocao(viagemId) });

function useMudarLocomocao<T>(viagemId: string, fn: (dados: T) => Promise<Locomocao>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (l) => {
      qc.setQueryData(chaves.locomocao(viagemId), l);
      void qc.invalidateQueries({ queryKey: chaves.viagem(viagemId), exact: true });
    },
  });
}

export const useDefinirLocomocao = (viagemId: string) => useMudarLocomocao(viagemId, (dados: { modo: ModoLocomocao; meios: MeioLocomocao[] }) => api.definirLocomocao(viagemId, dados));
export const useSalvarTrecho = (viagemId: string) =>
  useMudarLocomocao(viagemId, ({ trechoId, dados }: { trechoId?: string; dados: DadosTrecho }) => (trechoId ? api.editarTrecho(viagemId, trechoId, dados) : api.criarTrecho(viagemId, dados)));
export const useExcluirTrecho = (viagemId: string) => useMudarLocomocao(viagemId, (trechoId: string) => api.excluirTrecho(viagemId, trechoId));

// Minhas compras e o cancelamento com reembolso (decisão 32).
const COMPRAS = ["minhas-compras"] as const;
export const useMinhasCompras = () => useQuery({ queryKey: COMPRAS, queryFn: api.minhasCompras });
export function usePedirCancelamento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ compraId, motivo }: { compraId: string; motivo?: string }) => api.pedirCancelamento(compraId, motivo),
    onSuccess: () => qc.invalidateQueries({ queryKey: COMPRAS }),
  });
}
export const useCancelamentosAdmin = (situacao: FiltroCancelamentos) => useQuery({ queryKey: [...ADMIN, "cancelamentos", situacao], queryFn: () => api.adminCancelamentos(situacao) });
/** Aprovar ou recusar: muda a lista do painel e, ao estornar, o financeiro e o plano das viagens. */
export function useDecidirCancelamento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (d: { id: string; aprovar: true } | { id: string; aprovar: false; resposta: string }) => (d.aprovar ? api.aprovarCancelamento(d.id) : api.recusarCancelamento(d.id, d.resposta)),
    onSettled: () => qc.invalidateQueries({ queryKey: ADMIN }),
  });
}

export function useCancelarCompraAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (d: { compraId: string; motivo: string }) => api.cancelarCompraAdmin(d.compraId, d.motivo),
    onSettled: () => qc.invalidateQueries({ queryKey: ADMIN }),
  });
}

export function useCancelarAssinaturaAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (d: { id: string; motivo: string; quando: "renovacao" | "agora" }) => api.cancelarAssinaturaAdmin(d.id, d.motivo, d.quando),
    onSettled: () => qc.invalidateQueries({ queryKey: ADMIN }),
  });
}

// Notificações gerais (decisão 33): o que chega no celular, na conta e por viagem.
const PREFERENCIAS = ["notificacoes-preferencias"] as const;
export const usePreferenciasNotificacoes = () => useQuery({ queryKey: PREFERENCIAS, queryFn: api.preferenciasNotificacoes });
export function useMudarPreferencia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (m: { viagemId: string; ligadas: boolean } | { celular: boolean }) => ("celular" in m ? api.notificacoesNoCelular(m.celular) : api.notificacoesDaViagem(m.viagemId, m.ligadas)),
    onSettled: () => qc.invalidateQueries({ queryKey: PREFERENCIAS }),
  });
}

// --- 2.1: quem não tem conta (fantasma), o cofrinho, os parceiros de viagem e a lista por planilha ---

/** Mexer em quem não tem conta devolve a viagem; as contas também mudam (juntar passa tudo para a conta). */
function useMudarFantasma<V>(viagemId: string, fn: (v: V) => Promise<Viagem>) {
  const qc = useQueryClient();
  const invalidar = useInvalidarViagens();
  return useMutation({
    mutationFn: fn,
    onSuccess: (v) => {
      qc.setQueryData(chaves.viagem(viagemId), v);
      void qc.invalidateQueries({ predicate: (q) => q.queryKey[0] === "viagens" && q.queryKey[1] === viagemId && q.queryKey.length > 2 });
      void qc.invalidateQueries({ queryKey: chaves.parceiros });
      void invalidar();
    },
  });
}

export const useCriarFantasma = (viagemId: string) => useMudarFantasma(viagemId, (dados: DadosFantasma) => api.criarFantasma(viagemId, dados));
export const useEditarFantasma = (viagemId: string, usuarioId: string) => useMudarFantasma(viagemId, (dados: DadosFantasma) => api.editarFantasma(viagemId, usuarioId, dados));
export const useJuntarFantasma = (viagemId: string, fantasmaId: string) => useMudarFantasma(viagemId, (usuarioId: string) => api.juntarFantasma(viagemId, fantasmaId, usuarioId));

/** O Pix de quem não tem conta: quem organiza (ou a outra ponta) registra, e já vale. */
export function useRegistrarPix(viagemId: string) {
  const invalidar = useInvalidarContas(viagemId);
  return useMutation({ mutationFn: (dados: { de: string; para: string; valor: number }) => api.registrarPix(viagemId, dados), onSuccess: invalidar });
}

export const useCofrinho = (viagemId: string) => useQuery({ queryKey: chaves.cofrinho(viagemId), queryFn: () => api.cofrinho(viagemId) });

function useMudarCofrinho<V>(viagemId: string, fn: (v: V) => Promise<Cofrinho>) {
  const qc = useQueryClient();
  const invalidar = useInvalidarContas(viagemId);
  return useMutation({
    mutationFn: fn,
    onSuccess: (c) => {
      qc.setQueryData(chaves.cofrinho(viagemId), c);
      void invalidar();
    },
  });
}

export const useSalvarCofrinho = (viagemId: string) => useMudarCofrinho(viagemId, (aportes: { usuarioId: string; valor: number }[]) => api.salvarCofrinho(viagemId, aportes));
export const useDevolverDoCofrinho = (viagemId: string) => useMudarCofrinho(viagemId, ({ para, valor }: { para: string; valor: number }) => api.devolverDoCofrinho(viagemId, para, valor));

export const useParceiros = () => useQuery({ queryKey: chaves.parceiros, queryFn: api.parceiros });
export function useAdicionarParceiro() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (dados: { nome?: string; email?: string }) => api.adicionarParceiro(dados), onSuccess: () => qc.invalidateQueries({ queryKey: chaves.parceiros }) });
}
export function useTirarParceiro() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (id: string) => api.tirarParceiro(id), onSuccess: () => qc.invalidateQueries({ queryKey: chaves.parceiros }) });
}

export const useFormatoPlanilha = (viagemId: string) => useQuery({ queryKey: chaves.planilha(viagemId), queryFn: () => api.formatoPlanilha(viagemId), staleTime: 60_000 });
export function useImportarLista(viagemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (arquivo: string) => api.importarLista(viagemId, arquivo),
    onSuccess: ({ importados: _, ...lista }) => qc.setQueryData(chaves.compras(viagemId), lista),
  });
}
