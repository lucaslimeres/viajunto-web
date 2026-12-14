import { createFileRoute, Link } from "@tanstack/react-router";
import { PiggyBank, Sparkles } from "lucide-react";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AreaLogada } from "@/features/conta/area-logada";
import { ErroOuPlano } from "@/features/viagens/planos";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useCofrinho, useSalvarCofrinho } from "@/lib/consultas";
import { quando } from "@/lib/datas";
import { digitosParaValor, reais, reaisCurto } from "@/lib/dinheiro";
import type { Cofrinho } from "@/lib/tipos";

/**
 * O cofrinho da viagem (2.1, planos pagos): quem organiza anota quanto cada um deu, a despesa pode
 * sair dele e ele entra nas contas como mais uma pessoa. A sobra volta no acerto. Igual ao app.
 */
export const Route = createFileRoute("/viagens/$id/cofrinho")({
  component: () => (
    <AreaLogada>
      <TelaCofrinho />
    </AreaLogada>
  ),
});

function TelaCofrinho() {
  const { id } = Route.useParams();
  const cofrinho = useCofrinho(id);
  return (
    <Pagina>
      <Voltar to="/viagens/$id/contas" params={{ id }} rotulo="Contas" />
      {cofrinho.isError ? <Aviso>{mensagemErro(cofrinho.error)}</Aviso> : !cofrinho.data ? <Carregando /> : <Conteudo viagemId={id} c={cofrinho.data} />}
    </Pagina>
  );
}

const soNumeros = (t: string) => t.replace(/\D/g, "").replace(/^0+/, "").slice(0, 8);

function Conteudo({ viagemId, c }: { viagemId: string; c: Cofrinho }) {
  const salvar = useSalvarCofrinho(viagemId);
  const editar = c.podeEditar && c.liberado;
  const [digitos, setDigitos] = useState<Record<string, string>>(() => Object.fromEntries(c.aportes.map((a) => [a.pessoa.id, a.valor ? String(a.valor) : ""])));
  const mudou = c.aportes.some((a) => Number(digitos[a.pessoa.id] || 0) !== a.valor);

  return (
    <>
      <h1 className="font-display mb-6 text-4xl leading-tight">Cofrinho</h1>
      <div className="mb-6 rounded-[28px] bg-noite p-6 text-areia">
        <p className="flex items-center gap-2 text-sm font-semibold text-lavanda">
          <PiggyBank aria-hidden className="size-5" /> Para gastar
        </p>
        <p className="font-display text-5xl leading-tight">{reaisCurto(c.disponivel)}</p>
        <p className="text-sm text-lavanda">
          A galera deu {reais(c.dado)} · gastou {reais(c.usado)}
          {c.devolvido ? ` · voltou ${reais(c.devolvido)}` : ""}
        </p>
      </div>

      {!c.liberado ? (
        <div className="mb-6 flex flex-col gap-3 rounded-3xl border border-borda bg-white p-5">
          <p className="flex items-center gap-2 font-bold">
            <Sparkles aria-hidden className="size-5" /> O cofrinho é dos planos pagos
          </p>
          <p className="text-texto-2">Junte o dinheiro da galera antes da viagem e pague as despesas direto dele. Com um Passe, a viagem libera.</p>
          <Button asChild variant="grafite" className="self-start">
            <Link to="/viagens/$id/plano" params={{ id: viagemId }}>
              Ver planos
            </Link>
          </Button>
        </div>
      ) : (
        <p className="mb-6 text-texto-3">
          Quem deu dinheiro tem a receber nas contas. A despesa que sai do cofrinho é dividida como as outras, e o que sobrar volta para a galera no acerto.
        </p>
      )}

      <h2 className="mb-3 text-xl font-bold">Quem deu</h2>
      <ul className="mb-3 flex flex-col gap-3">
        {c.aportes.map((a) => (
          <li key={a.pessoa.id} className="flex items-center gap-3 rounded-3xl border border-borda bg-white px-4 py-3">
            <Avatar nome={a.pessoa.nome} tamanho={36} />
            <span className="min-w-0 flex-1">
              <span className={a.saiu ? "block font-semibold text-texto-3 [overflow-wrap:anywhere]" : "block font-semibold [overflow-wrap:anywhere]"}>{a.pessoa.nome}</span>
              {a.saiu ? <span className="block text-sm text-texto-3">Saiu da viagem</span> : null}
            </span>
            {editar ? (
              <Input
                aria-label={`Quanto ${a.pessoa.nome} deu`}
                inputMode="numeric"
                placeholder="0,00"
                value={digitosParaValor(digitos[a.pessoa.id] ?? "")}
                onChange={(e) => setDigitos((d) => ({ ...d, [a.pessoa.id]: soNumeros(e.target.value) }))}
                className="w-32 text-right font-semibold"
              />
            ) : (
              <span className={a.valor ? "font-bold" : "font-bold text-texto-3"}>{reais(a.valor)}</span>
            )}
          </li>
        ))}
      </ul>
      {editar ? (
        <div className="mb-8 flex flex-col gap-3">
          <p className="text-sm text-texto-3">Escreva o total que cada um já deu. Zerou? Apague o valor.</p>
          {salvar.error ? <ErroOuPlano erro={salvar.error} viagemId={viagemId} /> : null}
          <Button
            variant="piscina"
            className="self-start"
            disabled={!mudou || salvar.isPending}
            onClick={() =>
              salvar.mutate(c.aportes.filter((a) => Number(digitos[a.pessoa.id] || 0) !== a.valor).map((a) => ({ usuarioId: a.pessoa.id, valor: Number(digitos[a.pessoa.id] || 0) })))
            }
          >
            Salvar quanto cada um deu
          </Button>
        </div>
      ) : null}

      {c.despesas.length ? (
        <>
          <h2 className="mb-3 text-xl font-bold">Saiu do cofrinho</h2>
          <ul className="mb-8 flex flex-col gap-3">
            {c.despesas.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-3xl border border-borda bg-white px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold [overflow-wrap:anywhere]">{d.descricao}</span>
                  <span className="block text-sm text-texto-3">
                    {quando(d.criadoEm)}
                    {d.cofrinho < d.valor ? ` · de ${reais(d.valor)}` : ""}
                  </span>
                </span>
                <span className="font-bold">{reais(d.cofrinho)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {c.devolucoes.length ? (
        <>
          <h2 className="mb-3 text-xl font-bold">Voltou para a galera</h2>
          <ul className="flex flex-col gap-3">
            {c.devolucoes.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-3xl border border-borda bg-white px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold [overflow-wrap:anywhere]">{d.para.nome}</span>
                  <span className="block text-sm text-texto-3">{quando(d.criadoEm)}</span>
                </span>
                <span className="font-bold">{reais(d.valor)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}
