// Igual ao viajunto-mobile (src/lib/esquemas.ts). Mudou lá, mude aqui.
import { z } from "zod";
import type { DadosItem, InfoHospedagem } from "./tipos";

/** Mesmas regras da API, para avisar antes de enviar. */
export const esquemaNome = z.object({
  nome: z.string().trim().min(1, { error: "Diga como a galera te chama." }).max(40, { error: "Use até 40 letras." }),
});

/** Nome e datas. Desde a 2.1 os destinos vêm da lista (campo inteligente) e podem ficar para depois. */
export const esquemaViagem = z
  .object({
    nome: z.string().trim().min(1, { error: "Dê um nome para a viagem." }).max(60, { error: "Use até 60 letras no nome." }),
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

// --- 1.1: informações e roteiro ---

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const horaOpcional = z.string().trim().refine((h) => !h || HORA.test(h), { error: "Use a hora no formato 14:30." });

/**
 * As informações de cada acomodação (decisão 29; eram as "Informações" da viagem, 1.1). No formulário
 * tudo é texto; vazio vira `null` ao enviar (ver `paraDadosHospedagem`).
 */
export const esquemaHospedagem = z.object({
  checkInData: z.string(),
  checkInHora: horaOpcional,
  checkInNota: z.string().trim().max(80, { error: "Use até 80 letras." }),
  checkOutData: z.string(),
  checkOutHora: horaOpcional,
  checkOutNota: z.string().trim().max(80, { error: "Use até 80 letras." }),
  wifiRede: z.string().trim().max(60, { error: "Use até 60 letras." }),
  wifiSenha: z.string().trim().max(60, { error: "Use até 60 letras." }),
  regras: z.array(z.object({ texto: z.string().trim().min(1, { error: "Escreva a regra ou tire ela da lista." }).max(60, { error: "Use até 60 letras." }) })).max(20),
  destaques: z
    .array(
      z.object({
        titulo: z.string().trim().min(1, { error: "Dê um título." }).max(30, { error: "Use até 30 letras." }),
        valor: z.string().trim().min(1, { error: "Preencha o texto." }).max(40, { error: "Use até 40 letras." }),
        detalhe: z.string().trim().max(60, { error: "Use até 60 letras." }),
      }),
    )
    .max(8),
  contatos: z
    .array(
      z.object({
        nome: z.string().trim().min(1, { error: "Diga o nome do contato." }).max(40, { error: "Use até 40 letras." }),
        descricao: z.string().trim().max(80, { error: "Use até 80 letras." }),
        telefone: z.string().trim().refine((t) => !t || /^\+?[\d\s().-]{8,20}$/.test(t), { error: "Confira o telefone, com DDD." }),
      }),
    )
    .max(5),
});

export type FormHospedagem = z.infer<typeof esquemaHospedagem>;

const nulo = (t: string) => t.trim() || null;

/** A acomodação nova, sem nenhuma informação. */
export const HOSPEDAGEM_VAZIA: InfoHospedagem = {
  checkIn: { data: null, hora: null, nota: null },
  checkOut: { data: null, hora: null, nota: null },
  wifi: { rede: null, senha: null },
  regras: [],
  destaques: [],
  contatos: [],
};

export const paraFormHospedagem = (i: InfoHospedagem): FormHospedagem => ({
  checkInData: i.checkIn.data ?? "",
  checkInHora: i.checkIn.hora ?? "",
  checkInNota: i.checkIn.nota ?? "",
  checkOutData: i.checkOut.data ?? "",
  checkOutHora: i.checkOut.hora ?? "",
  checkOutNota: i.checkOut.nota ?? "",
  wifiRede: i.wifi.rede ?? "",
  wifiSenha: i.wifi.senha ?? "",
  regras: i.regras.map((texto) => ({ texto })),
  destaques: i.destaques.map((d) => ({ ...d, detalhe: d.detalhe ?? "" })),
  contatos: i.contatos.map((c) => ({ nome: c.nome, descricao: c.descricao ?? "", telefone: c.telefone ?? "" })),
});

export const paraDadosHospedagem = (f: FormHospedagem): InfoHospedagem => ({
  checkIn: { data: nulo(f.checkInData), hora: nulo(f.checkInHora), nota: nulo(f.checkInNota) },
  checkOut: { data: nulo(f.checkOutData), hora: nulo(f.checkOutHora), nota: nulo(f.checkOutNota) },
  wifi: { rede: nulo(f.wifiRede), senha: nulo(f.wifiSenha) },
  regras: f.regras.map((r) => r.texto.trim()),
  destaques: f.destaques.map((d) => ({ titulo: d.titulo.trim(), valor: d.valor.trim(), detalhe: nulo(d.detalhe) })),
  contatos: f.contatos.map((c) => ({ nome: c.nome.trim(), descricao: nulo(c.descricao), telefone: nulo(c.telefone) })),
});

/** Tipos de programa do roteiro, na ordem da tela. */
export const TIPOS_ROTEIRO = [
  { valor: "passeio", titulo: "Passeio" },
  { valor: "festa", titulo: "Festa ou bloco" },
  { valor: "refeicao", titulo: "Comida" },
  { valor: "deslocamento", titulo: "Deslocamento" },
  { valor: "casa", titulo: "Na casa" },
  { valor: "outro", titulo: "Outro" },
] as const;

export const esquemaItem = z.object({
  data: z.string().min(1, { error: "Escolha o dia do programa." }),
  hora: horaOpcional,
  titulo: z.string().trim().min(1, { error: "Dê um nome para o programa." }).max(60, { error: "Use até 60 letras." }),
  detalhe: z.string().trim().max(120, { error: "Use até 120 letras." }),
  tipo: z.enum(["passeio", "deslocamento", "casa", "refeicao", "festa", "outro"]),
  opcional: z.boolean(),
});

export type FormItem = z.infer<typeof esquemaItem>;

export const paraDadosItem = (f: FormItem): DadosItem => ({ ...f, hora: nulo(f.hora), titulo: f.titulo.trim(), detalhe: nulo(f.detalhe) });

export const esquemaDia = z.object({
  titulo: z.string().trim().max(60, { error: "Use até 60 letras." }),
  aviso: z.string().trim().max(200, { error: "Use até 200 letras." }),
});

export type FormDia = z.infer<typeof esquemaDia>;

// --- 1.3: despesas e Pix ---

/** Categorias da despesa, na ordem da tela. Os valores são os da API. */
export const CATEGORIAS_DESPESA = [
  { valor: "mercado", titulo: "Mercado" },
  { valor: "bebida", titulo: "Bebida" },
  { valor: "comida", titulo: "Comida" },
  { valor: "casa", titulo: "Casa" },
  { valor: "transporte", titulo: "Transporte" },
  { valor: "outro", titulo: "Outros" },
] as const;

/** O nome da categoria no "Outros" (até 30 letras). Vazio: fica só "Outros". */
export const esquemaCategoriaNome = z
  .string()
  .transform((t) => t.replace(/\s+/g, " ").trim())
  .pipe(z.string().max(30, { error: "O nome da categoria pode ter até 30 letras." }));

export const DIVISOES = [
  { valor: "igual", titulo: "Igual para todos" },
  { valor: "participantes", titulo: "Só quem participou" },
  { valor: "valores", titulo: "Valor por pessoa" },
] as const;

/** Tipos de chave Pix, com o exemplo do campo. A API confere os dígitos e normaliza. */
export const TIPOS_PIX = [
  { valor: "telefone", titulo: "Celular", exemplo: "(11) 98765-4321", teclado: "phone-pad" },
  { valor: "cpf", titulo: "CPF", exemplo: "000.000.000-00", teclado: "number-pad" },
  { valor: "email", titulo: "E-mail", exemplo: "voce@email.com", teclado: "email-address" },
  { valor: "cnpj", titulo: "CNPJ", exemplo: "00.000.000/0000-00", teclado: "number-pad" },
  { valor: "aleatoria", titulo: "Aleatória", exemplo: "Cole a chave do seu banco", teclado: "default" },
] as const;

export const esquemaDescricaoDespesa = z.string().trim().min(1, { error: "Diga o que foi, como Mercado." }).max(60, { error: "A descrição pode ter até 60 letras." });

/** R$ 100.000,00, o máximo da API por despesa ou Pix. */
export const VALOR_MAXIMO = 10_000_000;

// --- 1.4: carros e lista de compras ---

/** Lugares do carro, contando quem dirige. Os limites são os da API. */
export const LUGARES_CARRO = { min: 2, max: 15 } as const;

export const esquemaCarro = z.object({
  nome: z.string().trim().min(1, { error: "Dê um nome para o carro, como Carro da Ana." }).max(40, { error: "O nome do carro pode ter até 40 letras." }),
  lugares: z
    .number()
    .int()
    .min(LUGARES_CARRO.min, { error: `O carro precisa ter pelo menos ${LUGARES_CARRO.min} lugares.` })
    .max(LUGARES_CARRO.max, { error: `Até ${LUGARES_CARRO.max} lugares por carro.` }),
  saida: z.string().trim().max(80, { error: "A saída pode ter até 80 letras." }),
});

/** Como a pessoa vai quando não vai de carro. "Ainda não sei" volta para quem está sem carro. */
export const OPCOES_TRANSPORTE = [
  { valor: "passagem", titulo: "Ônibus ou avião" },
  { valor: "por_conta", titulo: "Vou por conta" },
  { valor: "nao_sei", titulo: "Ainda não sei" },
] as const;

export const esquemaDetalheTransporte = z.string().trim().max(80, { error: "O detalhe pode ter até 80 letras." });

export const esquemaItemCompra = z.object({
  nome: z.string().trim().min(1, { error: "Diga o que comprar, como Carvão." }).max(60, { error: "O item pode ter até 60 letras." }),
  quantidade: z.string().trim().max(30, { error: "A quantidade pode ter até 30 letras." }),
  observacao: z.string().trim().max(200, { error: "A observação pode ter até 200 letras." }).default(""),
});

// --- 1.6: desafios e votações ---

/** Título e opções escritas, com os limites da API. As opções vazias saem antes de enviar. */
export const esquemaDesafio = z
  .object({
    tipo: z.enum(["votacao", "desafio"]),
    titulo: z.string().trim().max(80, { error: "O título pode ter até 80 letras." }),
    alvo: z.enum(["pessoas", "opcoes"]),
    opcoes: z.array(z.string().trim().max(60, { error: "A opção pode ter até 60 letras." })).transform((o) => o.filter(Boolean)),
  })
  .superRefine((d, ctx) => {
    if (!d.titulo) ctx.addIssue({ code: "custom", path: ["titulo"], message: d.tipo === "desafio" ? "Escreva o desafio." : "Escreva a pergunta." });
    if (d.tipo === "votacao" && d.alvo === "opcoes") {
      if (d.opcoes.length < 2) ctx.addIssue({ code: "custom", path: ["opcoes"], message: "Escreva pelo menos 2 opções." });
      else if (new Set(d.opcoes.map((o) => o.toLowerCase())).size !== d.opcoes.length) ctx.addIssue({ code: "custom", path: ["opcoes"], message: "Tem opção repetida." });
    }
  });

/** Primeira mensagem de erro de cada campo, para mostrar embaixo dele. */
export function errosDe(resultado: z.ZodSafeParseResult<unknown>): Record<string, string> {
  if (resultado.success) return {};
  const erros: Record<string, string> = {};
  for (const i of resultado.error.issues) {
    const campo = String(i.path[0] ?? "");
    erros[campo] ??= i.message;
  }
  return erros;
}

// --- 2.1: quem não tem conta (fantasma) e os parceiros de viagem ---

const emailOpcional = z
  .string()
  .trim()
  .toLowerCase()
  .refine((e) => e === "" || z.email().safeParse(e).success, { error: "Esse e-mail não parece certo. Confira ou deixe em branco." });

/** Nome e, se souber, o e-mail de quem ainda não tem conta. */
export const esquemaFantasma = z.object({
  nome: z.string().trim().min(1, { error: "Diga o nome da pessoa." }).max(40, { error: "Use até 40 letras." }),
  email: emailOpcional,
});

/** Parceiro novo: o e-mail de quem já tem conta, ou o nome (e o e-mail, se souber) de quem não tem. */
export const esquemaParceiro = z
  .object({ nome: z.string().trim().max(40, { error: "Use até 40 letras." }), email: emailOpcional })
  .refine((d) => d.nome !== "" || d.email !== "", { path: ["nome"], error: "Diga o nome ou o e-mail da pessoa." });
