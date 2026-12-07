import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Selo } from "@/components/ui/app";
import { reais } from "@/lib/dinheiro";
import { dataHora } from "./formatos";
import type { CompraAdmin } from "@/lib/tipos";
import { cn } from "@/lib/utils";

/** Um número grande com o rótulo e, se tiver, um apoio embaixo. */
export function Numero({ rotulo, valor, apoio }: { rotulo: string; valor: ReactNode; apoio?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-3xl border border-borda bg-white p-5">
      <p className="text-sm font-semibold text-texto-3">{rotulo}</p>
      <p className="font-display text-3xl leading-tight">{valor}</p>
      {apoio ? <p className="text-sm text-texto-3">{apoio}</p> : null}
    </div>
  );
}

export function Secao({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

const diaMes = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/**
 * Barras por dia (uma série só, então sem legenda: o título diz o que é). Passar o mouse ou o
 * foco mostra o dia e o número; a tabela por trás serve para leitor de tela.
 */
export function BarrasPorDia({ titulo, dados }: { titulo: string; dados: { dia: string; valor: number }[] }) {
  const [ativo, setAtivo] = useState<number | null>(null);
  const maximo = Math.max(1, ...dados.map((d) => d.valor));
  const total = dados.reduce((t, d) => t + d.valor, 0);
  const marcado = ativo === null ? null : dados[ativo];
  return (
    <figure className="flex flex-col gap-3 rounded-3xl border border-borda bg-white p-5">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-bold">{titulo}</span>
        <span className="text-sm text-texto-3" aria-live="polite">
          {marcado ? `${diaMes(marcado.dia)}: ${marcado.valor}` : `${total} nos últimos 30 dias`}
        </span>
      </figcaption>
      <div className="relative flex h-32 items-end gap-[2px] border-b border-borda" aria-hidden onMouseLeave={() => setAtivo(null)}>
        {dados.map((d, i) => (
          <div key={d.dia} className="flex h-full flex-1 items-end" onMouseEnter={() => setAtivo(i)}>
            <div
              className={cn("w-full rounded-t-[4px] bg-coral", ativo !== null && ativo !== i && "opacity-40")}
              style={{ height: d.valor ? `${Math.max(3, (d.valor / maximo) * 100)}%` : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs text-texto-3" aria-hidden>
        <span>{dados[0] ? diaMes(dados[0].dia) : ""}</span>
        <span>máx. {maximo}</span>
        <span>{dados.at(-1) ? diaMes(dados.at(-1)!.dia) : ""}</span>
      </div>
      <table className="sr-only">
        <caption>{titulo} por dia</caption>
        <tbody>
          {dados.map((d) => (
            <tr key={d.dia}>
              <th scope="row">{diaMes(d.dia)}</th>
              <td>{d.valor}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

const METODO: Record<CompraAdmin["metodo"], string> = { pix: "Pix", cartao: "Cartão", loja: "Loja", cortesia: "Cortesia" };

const SITUACAO: Record<CompraAdmin["situacao"], { texto: string; tom: "piscina" | "sol" | "coral" | "areia" }> = {
  paga: { texto: "Paga", tom: "piscina" },
  aguardando: { texto: "Aguardando", tom: "sol" },
  falhou: { texto: "Falhou", tom: "coral" },
  expirada: { texto: "Expirada", tom: "areia" },
  estornada: { texto: "Estornada", tom: "coral" },
};

/** As compras de Passe, com a viagem (quando `comViagem`), quem comprou e a situação. */
export function TabelaCompras({ compras, comViagem = true }: { compras: CompraAdmin[]; comViagem?: boolean }) {
  if (!compras.length) return <p className="text-texto-3">Nenhuma compra por aqui.</p>;
  return (
    <div className="overflow-x-auto rounded-3xl border border-borda bg-white">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-borda text-texto-3">
          <tr>
            <th className="px-4 py-3 font-semibold">Quando</th>
            <th className="px-4 py-3 font-semibold">Passe</th>
            {comViagem ? <th className="px-4 py-3 font-semibold">Viagem</th> : null}
            <th className="px-4 py-3 font-semibold">Quem</th>
            <th className="px-4 py-3 font-semibold">Forma</th>
            <th className="px-4 py-3 text-right font-semibold">Valor</th>
            <th className="px-4 py-3 font-semibold">Situação</th>
          </tr>
        </thead>
        <tbody>
          {compras.map((c) => (
            <tr key={c.id} className="border-b border-borda last:border-0">
              <td className="px-4 py-3 whitespace-nowrap">{dataHora(c.criadoEm)}</td>
              <td className="px-4 py-3">{c.nome}</td>
              {comViagem ? (
                <td className="px-4 py-3">
                  {c.viagem ? (
                    <Link to="/admin/viagens/$id" params={{ id: c.viagem.id }} className="font-semibold text-link hover:underline">
                      {c.viagem.nome}
                    </Link>
                  ) : (
                    <span className="text-texto-3">Apagada</span>
                  )}
                </td>
              ) : null}
              <td className="px-4 py-3">{c.comprador ? (c.comprador.nome ?? c.comprador.email) : <span className="text-texto-3">Conta apagada</span>}</td>
              <td className="px-4 py-3" title={c.observacao ?? undefined}>
                {METODO[c.metodo]}
                {c.observacao ? <span className="block text-xs text-texto-3">{c.observacao}</span> : null}
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap">{reais(c.valor)}</td>
              <td className="px-4 py-3">
                <Selo tom={SITUACAO[c.situacao].tom}>{SITUACAO[c.situacao].texto}</Selo>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
