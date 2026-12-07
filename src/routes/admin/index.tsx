import { createFileRoute } from "@tanstack/react-router";
import { Aviso, Carregando } from "@/components/ui/app";
import { BarrasPorDia, Numero, Secao } from "@/features/admin/pecas";
import { mensagemErro } from "@/lib/api";
import { usePainelAdmin } from "@/lib/consultas";
import { reais } from "@/lib/dinheiro";

/** Dashboard: como o Viajunto está agora, e os cadastros e viagens dos últimos 30 dias. */
export const Route = createFileRoute("/admin/")({ component: Dashboard });

const milhar = (n: number) => n.toLocaleString("pt-BR");

function variacao(agora: number, antes: number) {
  if (!antes) return agora ? "Primeiras vendas: o mês passado zerou" : "Sem vendas no mês passado";
  const p = Math.round(((agora - antes) / antes) * 100);
  return `${p >= 0 ? "+" : ""}${p}% contra o mês passado (${reais(antes)})`;
}

function Dashboard() {
  const painel = usePainelAdmin();
  if (painel.isError) return <Aviso>{mensagemErro(painel.error)}</Aviso>;
  if (!painel.data) return <Carregando />;
  const p = painel.data;
  return (
    <div className="flex flex-col gap-10">
      <h1 className="font-display text-4xl leading-tight">Dashboard</h1>

      <Secao titulo="Agora">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Numero rotulo="Pessoas com conta" valor={milhar(p.usuarios.total)} apoio={`+${milhar(p.usuarios.novos7)} na semana · +${milhar(p.usuarios.novos30)} em 30 dias`} />
          <Numero rotulo="Viagens ativas" valor={milhar(p.viagens.ativas)} apoio={`${milhar(p.viagens.total)} criadas no total · ${p.viagens.mediaDePessoas.toLocaleString("pt-BR")} pessoas por viagem`} />
          <Numero rotulo="Receita do mês" valor={reais(p.receita.valor)} apoio={`${p.receita.vendas} ${p.receita.vendas === 1 ? "Passe vendido" : "Passes vendidos"} · ${variacao(p.receita.valor, p.receita.mesAnterior)}`} />
          <Numero rotulo="Assinaturas ativas" valor={milhar(p.assinaturas.total)} apoio={`${p.assinaturas.mensal} mensais · ${p.assinaturas.anual} anuais · MRR ${reais(p.assinaturas.mrr)}`} />
        </div>
      </Secao>

      <Secao titulo="Últimos 30 dias">
        <div className="grid gap-4 lg:grid-cols-2">
          <BarrasPorDia titulo="Cadastros" dados={p.serie.map((d) => ({ dia: d.dia, valor: d.usuarios }))} />
          <BarrasPorDia titulo="Viagens criadas" dados={p.serie.map((d) => ({ dia: d.dia, valor: d.viagens }))} />
        </div>
      </Secao>

      <Secao titulo="Viagens ativas por plano">
        <div className="grid gap-4 sm:grid-cols-3">
          <Numero rotulo="No Gratuito ou na Assinatura" valor={milhar(p.viagens.ativas - p.viagens.ativasComPasse.viagem - p.viagens.ativasComPasse.galera)} />
          <Numero rotulo="Com o Passe Viagem" valor={milhar(p.viagens.ativasComPasse.viagem)} />
          <Numero rotulo="Com o Passe Galera" valor={milhar(p.viagens.ativasComPasse.galera)} />
        </div>
      </Secao>

      {p.pendentes ? (
        <Secao titulo="Viagens ativas com algo a configurar">
          <div className="grid gap-4 sm:grid-cols-3">
            <Numero rotulo="Sem destino da lista" valor={milhar(p.pendentes.destinos)} />
            <Numero rotulo="Sem acomodação" valor={milhar(p.pendentes.acomodacao)} />
            <Numero rotulo="Sem locomoção" valor={milhar(p.pendentes.locomocao)} />
          </div>
        </Secao>
      ) : null}

      <Secao titulo="Uso do app">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Numero rotulo="Despesas lançadas" valor={milhar(p.uso.despesas)} />
          <Numero rotulo="Fotos na galeria" valor={milhar(p.uso.fotos)} />
          <Numero rotulo="Desafios e votações" valor={milhar(p.uso.desafios)} />
          <Numero rotulo="Notas fiscais lidas" valor={milhar(p.uso.notas)} />
        </div>
      </Secao>
    </div>
  );
}
