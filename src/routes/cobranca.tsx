import { createFileRoute, useRouter } from "@tanstack/react-router";
import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { CompraFechada } from "@/features/viagens/planos";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useCobranca, usePlanos, useSalvarCobranca } from "@/lib/consultas";
import { celularValido, cpfValido, mascararCelular, mascararCpf } from "@/lib/planos";

/**
 * CPF e celular para pagar (2.0). Vão direto para a Pagar.me; a API guarda só o id do cliente de lá.
 * Por isso os campos sempre abrem vazios: a tela diz se já tem cadastro e confirma quando salva. Igual ao app.
 */
export const Route = createFileRoute("/cobranca")({
  component: () => (
    <AreaLogada>
      <TelaCobranca />
    </AreaLogada>
  ),
});

function TelaCobranca() {
  const router = useRouter();
  const salvar = useSalvarCobranca();
  const cobranca = useCobranca();
  const catalogo = usePlanos();
  const [salvo, setSalvo] = useState(false);
  const [cpf, setCpf] = useState("");
  const [celular, setCelular] = useState("");
  const [enviou, setEnviou] = useState(false);
  const erroCpf = !cpfValido(cpf) ? (cpf ? "Esse CPF não é válido. Confira os números." : "Informe o CPF.") : undefined;
  const erroCelular = !celularValido(celular) ? "Informe o celular com DDD." : undefined;

  return (
    <Pagina>
      <Voltar to="/pagamento" rotulo="Planos e pagamento" />
      <h1 className="font-display mb-3 text-4xl leading-tight">{cobranca.data?.cadastro ? "Dados de cobrança" : "Quase lá"}</h1>
      <p className="mb-6 text-texto-2">A Pagar.me, que processa o pagamento, pede seu CPF e celular (o Pix exige os dois). Eles vão direto para lá e não ficam guardados com a gente.</p>
      {salvo ? (
        <section role="status" className="flex flex-col gap-3 rounded-3xl border border-piscina bg-piscina-claro p-6 text-tinta-piscina">
          <CircleCheck aria-hidden className="size-8" />
          <h2 className="font-display text-2xl">Dados salvos!</h2>
          <p>Seu CPF e celular já estão na Pagar.me. Agora é só escolher como pagar.</p>
          <Button variant="grafite" className="self-start" onClick={() => router.history.back()}>
            Continuar
          </Button>
        </section>
      ) : !cobranca.data || !catalogo.data ? (
        cobranca.isError || catalogo.isError ? <Aviso>{mensagemErro(cobranca.error ?? catalogo.error)}</Aviso> : <Carregando />
      ) : !catalogo.data.chavePublica ? (
        <CompraFechada />
      ) : (
        <>
        {cobranca.data.cadastro ? (
          <p role="status" className="mb-6 flex items-start gap-3 rounded-3xl bg-piscina-claro p-5 text-tinta-piscina">
            <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
            <span>
              <span className="block font-bold">Seus dados já estão salvos na Pagar.me</span>
              Como o CPF não fica com a gente, os campos aparecem em branco. Preencha só se quiser trocar.
            </span>
          </p>
        ) : null}
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            setEnviou(true);
            if (erroCpf || erroCelular) return;
            salvar.mutate(
              { cpf: cpf.replace(/\D/g, ""), telefone: celular.replace(/\D/g, "") },
              {
                onSuccess: () => {
                  setSalvo(true);
                  setCpf("");
                  setCelular("");
                  setEnviou(false);
                },
              },
            );
          }}
        >
          <Campo rotulo="CPF" placeholder="000.000.000-00" inputMode="numeric" autoComplete="off" value={cpf} onChange={(e) => setCpf(mascararCpf(e.target.value))} erro={enviou ? erroCpf : undefined} maxLength={14} />
          <Campo rotulo="Celular com DDD" placeholder="(11) 98765-4321" inputMode="tel" autoComplete="tel-national" value={celular} onChange={(e) => setCelular(mascararCelular(e.target.value))} erro={enviou ? erroCelular : undefined} maxLength={15} />
          <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
          <Button type="submit" variant="piscina" tamanho="grande" disabled={salvar.isPending}>
            {cobranca.data.cadastro ? "Atualizar dados" : "Salvar dados"}
          </Button>
        </form>
        </>
      )}
    </Pagina>
  );
}
