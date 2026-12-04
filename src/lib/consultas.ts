// Igual ao viajunto-mobile (src/lib/consultas.ts).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { DadosInfo, DadosItem, DadosViagem, ItemRoteiro, NovaDenuncia, Roteiro } from "./tipos";

export const chaves = {
  viagens: ["viagens"] as const,
  viagem: (id: string) => ["viagens", id] as const,
  convite: (codigo: string) => ["convite", codigo] as const,
  bloqueados: ["bloqueados"] as const,
  info: (id: string) => ["viagens", id, "info"] as const,
  roteiro: (id: string) => ["viagens", id, "roteiro"] as const,
  notificacoes: (viagemId?: string) => (viagemId ? (["notificacoes", viagemId] as const) : (["notificacoes"] as const)),
};

export const useViagens = () => useQuery({ queryKey: chaves.viagens, queryFn: api.viagens });

export const useViagem = (id: string) => useQuery({ queryKey: chaves.viagem(id), queryFn: () => api.viagem(id) });

export const usePreviaConvite = (codigo: string | null) =>
  useQuery({ queryKey: chaves.convite(codigo ?? ""), queryFn: () => api.previaConvite(codigo!), enabled: !!codigo, retry: false });

/** Depois de qualquer mudança numa viagem, a lista e o detalhe são buscados de novo. */
function useInvalidarViagens() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: chaves.viagens });
}

export function useCriarViagem() {
  const invalidar = useInvalidarViagens();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dados: DadosViagem) => api.criarViagem(dados),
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
    mutationFn: (dados: Partial<DadosViagem>) => api.editarViagem(id, dados),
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

export function useRenovarConvite(viagemId: string) {
  const invalidar = useInvalidarViagens();
  return useMutation({ mutationFn: () => api.renovarConvite(viagemId), onSuccess: () => void invalidar() });
}

export function useEntrarNaViagem() {
  const invalidar = useInvalidarViagens();
  return useMutation({ mutationFn: (codigo: string) => api.entrarNaViagem(codigo), onSuccess: () => void invalidar() });
}

export const useBloqueados = () => useQuery({ queryKey: chaves.bloqueados, queryFn: api.bloqueados });

export const useDenunciar = () => useMutation({ mutationFn: (denuncia: NovaDenuncia) => api.denunciar(denuncia) });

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

// --- 1.1: informações e roteiro ---

export const useInfo = (viagemId: string) => useQuery({ queryKey: chaves.info(viagemId), queryFn: () => api.info(viagemId) });

export function useSalvarInfo(viagemId: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (dados: DadosInfo) => api.salvarInfo(viagemId, dados), onSuccess: (i) => qc.setQueryData(chaves.info(viagemId), i) });
}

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
