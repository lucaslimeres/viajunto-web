// Igual ao viajunto-mobile (src/lib/esquemas.ts). Mudou lá, mude aqui.
import { z } from "zod";

/** Mesmas regras da API, para avisar antes de enviar. */
export const esquemaNome = z.object({
  nome: z.string().trim().min(1, { error: "Diga como a galera te chama." }).max(40, { error: "Use até 40 letras." }),
});

export const esquemaViagem = z
  .object({
    nome: z.string().trim().min(1, { error: "Dê um nome para a viagem." }).max(60, { error: "Use até 60 letras no nome." }),
    destino: z.string().trim().min(1, { error: "Diga para onde vocês vão." }).max(80, { error: "Use até 80 letras no destino." }),
    dataIda: z.string({ error: "Escolha a data de ida." }).min(1, { error: "Escolha a data de ida." }),
    dataVolta: z.string({ error: "Escolha a data de volta." }).min(1, { error: "Escolha a data de volta." }),
  })
  .refine((d) => !d.dataIda || !d.dataVolta || d.dataVolta >= d.dataIda, {
    error: "A volta precisa ser no mesmo dia da ida ou depois.",
    path: ["dataVolta"],
  });

export type FormViagem = z.infer<typeof esquemaViagem>;

/** Motivos de denúncia, na ordem da tela. Os valores são os da API. */
export const MOTIVOS_DENUNCIA = [
  { valor: "ofensivo", titulo: "Ofensivo ou discurso de ódio" },
  { valor: "assedio", titulo: "Assédio ou ameaça" },
  { valor: "golpe", titulo: "Golpe, spam ou cobrança suspeita" },
  { valor: "sexual", titulo: "Conteúdo sexual ou impróprio" },
  { valor: "outro", titulo: "Outro motivo" },
] as const;

export const esquemaDenuncia = z.object({
  motivo: z.enum(["ofensivo", "assedio", "golpe", "sexual", "outro"], { error: "Escolha um motivo." }),
  detalhe: z.string().trim().max(500, { error: "Use até 500 letras no detalhe." }),
});

export type FormDenuncia = z.infer<typeof esquemaDenuncia>;

/** Texto da confirmação de bloqueio, igual no app e no site. */
export const AVISO_BLOQUEIO =
  "A pessoa não fica sabendo. Ela sai das viagens que você organiza e não entra mais nelas pelo convite. Nas outras viagens, o nome dela fica escondido para você.";
