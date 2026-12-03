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
