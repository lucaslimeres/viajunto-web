import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Campo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useSalvarCobranca } from "@/lib/consultas";
import { celularValido, cpfValido, mascararCelular, mascararCpf } from "@/lib/planos";

/** CPF e celular para pagar (2.0). Vão direto para a Pagar.me; a API guarda só o id do cliente de lá. Igual ao app. */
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
  const [cpf, setCpf] = useState("");
  const [celular, setCelular] = useState("");
  const [enviou, setEnviou] = useState(false);
  const erroCpf = !cpfValido(cpf) ? (cpf ? "Esse CPF não é válido. Confira os números." : "Informe o CPF.") : undefined;
  const erroCelular = !celularValido(celular) ? "Informe o celular com DDD." : undefined;

  return (
    <Pagina>
      <Voltar to="/pagamento" rotulo="Planos e pagamento" />
      <h1 className="font-display mb-3 text-4xl leading-tight">Quase lá</h1>
      <p className="mb-6 text-texto-2">A Pagar.me, que processa o pagamento, pede seu CPF e celular (o Pix exige os dois). Eles vão direto para lá e não ficam guardados com a gente.</p>
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          setEnviou(true);
          if (erroCpf || erroCelular) return;
          salvar.mutate({ cpf: cpf.replace(/\D/g, ""), telefone: celular.replace(/\D/g, "") }, { onSuccess: () => router.history.back() });
        }}
      >
        <Campo rotulo="CPF" placeholder="000.000.000-00" inputMode="numeric" autoComplete="off" value={cpf} onChange={(e) => setCpf(mascararCpf(e.target.value))} erro={enviou ? erroCpf : undefined} maxLength={14} />
        <Campo rotulo="Celular com DDD" placeholder="(11) 98765-4321" inputMode="tel" autoComplete="tel-national" value={celular} onChange={(e) => setCelular(mascararCelular(e.target.value))} erro={enviou ? erroCelular : undefined} maxLength={15} />
        <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
        <Button type="submit" variant="piscina" tamanho="grande" disabled={salvar.isPending}>
          Salvar dados
        </Button>
      </form>
    </Pagina>
  );
}
