// Igual ao viajunto-mobile (src/lib/consultas.ts).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { DadosViagem } from "./tipos";

export const chaves = {
  viagens: ["viagens"] as const,
  viagem: (id: string) => ["viagens", id] as const,
  convite: (codigo: string) => ["convite", codigo] as const,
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
