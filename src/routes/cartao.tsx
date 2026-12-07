import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Campo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Marcar } from "@/features/viagens/contas";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { conferirCartao, limparNomeCartao, mascararNumeroCartao, soDigitos, tamanhoCvv } from "@/lib/cartao";
import { useCobranca, usePlanos, useSalvarCartao } from "@/lib/consultas";
import { FalhaNoCartao, tokenizarCartao } from "@/lib/pagarme";

/**
 * Cadastrar um cartão (2.0). Número e CVV vão do navegador direto para a Pagar.me, que devolve um
 * token; só o token vai para a API. Igual ao app.
 */
export const Route = createFileRoute("/cartao")({
  component: () => (
    <AreaLogada>
      <TelaCartao />
    </AreaLogada>
  ),
});

function TelaCartao() {
  const router = useRouter();
  const catalogo = usePlanos();
  const cobranca = useCobranca();
  const salvar = useSalvarCartao();
  const [numero, setNumero] = useState("");
  const [nome, setNome] = useState("");
  const [mes, setMes] = useState("");
  const [ano, setAno] = useState("");
  const [cvv, setCvv] = useState("");
  const [principal, setPrincipal] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const temCartao = (cobranca.data?.cartoes.length ?? 0) > 0;

  async function enviar() {
    setFalha(null);
    const dados = { numero, nome, mes, ano, cvv };
    const erro = conferirCartao(dados);
    if (erro) return setFalha(erro);
    const chave = catalogo.data?.chavePublica;
    if (!chave) return setFalha("A compra abre em breve. Por enquanto, tudo segue no plano de agora.");
    setConferindo(true);
    try {
      const token = await tokenizarCartao(chave, dados);
      await salvar.mutateAsync({ token, principal: temCartao ? principal : undefined });
      router.history.back();
    } catch (e) {
      setFalha(e instanceof FalhaNoCartao ? e.message : mensagemErro(e));
    } finally {
      setConferindo(false);
    }
  }

  return (
    <Pagina>
      <Voltar to="/pagamento" rotulo="Planos e pagamento" />
      <h1 className="font-display mb-4 text-4xl leading-tight">Cartão de crédito</h1>
      {cobranca.data && !cobranca.data.cadastro ? (
        <div className="flex flex-col gap-3">
          <p>Antes do cartão, preencha seus dados de cobrança (CPF e celular).</p>
          <Button asChild variant="grafite" className="self-start">
            <Link to="/cobranca">Preencher dados de cobrança</Link>
          </Button>
        </div>
      ) : (
        <form
          noValidate
          autoComplete="on"
          className="flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            void enviar();
          }}
        >
          <p className="flex items-center gap-2 rounded-2xl bg-piscina-claro p-3 text-sm text-tinta-piscina">
            <Lock aria-hidden className="size-4 shrink-0" /> Os dados vão direto para a Pagar.me. A gente não vê nem guarda o número do cartão.
          </p>
          <Campo rotulo="Número do cartão" placeholder="0000 0000 0000 0000" inputMode="numeric" autoComplete="cc-number" value={numero} onChange={(e) => setNumero(mascararNumeroCartao(e.target.value))} maxLength={23} />
          <Campo rotulo="Nome impresso no cartão" placeholder="COMO ESTÁ NO CARTÃO" autoComplete="cc-name" autoCorrect="off" value={nome} onChange={(e) => setNome(limparNomeCartao(e.target.value))} />
          <div className="grid grid-cols-3 gap-3">
            <Campo rotulo="Mês" placeholder="MM" inputMode="numeric" autoComplete="cc-exp-month" value={mes} onChange={(e) => setMes(soDigitos(e.target.value, 2))} maxLength={2} />
            <Campo rotulo="Ano" placeholder="AA" inputMode="numeric" autoComplete="cc-exp-year" value={ano} onChange={(e) => setAno(soDigitos(e.target.value, 2))} maxLength={2} />
            <Campo rotulo="CVV" placeholder={tamanhoCvv(numero) === 4 ? "0000" : "000"} inputMode="numeric" autoComplete="cc-csc" type="password" value={cvv} onChange={(e) => setCvv(soDigitos(e.target.value, tamanhoCvv(numero)))} maxLength={4} />
          </div>
          {temCartao ? <Marcar rotulo="Usar como principal" valor={principal} aoMudar={setPrincipal} /> : null}
          <p className="text-sm text-texto-3">Para conferir o cartão, a Pagar.me faz uma reserva de R$ 1,00 e cancela na hora.</p>
          <Aviso>{falha}</Aviso>
          <Button type="submit" variant="piscina" tamanho="grande" disabled={conferindo}>
            Salvar cartão
          </Button>
        </form>
      )}
    </Pagina>
  );
}
