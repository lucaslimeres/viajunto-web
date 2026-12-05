import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Marcar, Pilulas } from "@/features/viagens/contas";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useLogistica, useSalvarTransporte } from "@/lib/consultas";
import { esquemaDetalheTransporte, OPCOES_TRANSPORTE } from "@/lib/esquemas";
import type { Logistica } from "@/lib/tipos";

type Opcao = (typeof OPCOES_TRANSPORTE)[number]["valor"];

/** Quem não vai de carro: ônibus ou avião (já comprei a passagem?), por conta ou ainda não sei. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/transporte")({
  component: () => (
    <AreaLogada>
      <TelaTransporte />
    </AreaLogada>
  ),
});

function TelaTransporte() {
  const { id } = Route.useParams();
  const logistica = useLogistica(id);
  const l = logistica.data;
  return (
    <Pagina>
      <Voltar to="/viagens/$id/carros" params={{ id }} rotulo="Carros" />
      {logistica.isError ? (
        <Aviso>{mensagemErro(logistica.error)}</Aviso>
      ) : !l ? (
        <Carregando />
      ) : (
        <Formulario viagemId={id} eu={l.eu} carro={l.carros.find((c) => c.id === l.eu.carroId)?.nome} />
      )}
    </Pagina>
  );
}

function Formulario({ viagemId, eu, carro }: { viagemId: string; eu: Logistica["eu"]; carro?: string }) {
  const navigate = useNavigate();
  const salvar = useSalvarTransporte(viagemId);
  const [opcao, setOpcao] = useState<Opcao>(eu.modo === "passagem" || eu.modo === "por_conta" ? eu.modo : eu.modo === "carro" ? "passagem" : "nao_sei");
  const [comprada, setComprada] = useState(eu.comprada);
  const [detalhe, setDetalhe] = useState(eu.detalhe ?? "");
  const validacao = esquemaDetalheTransporte.safeParse(detalhe);

  return (
    <>
      <h1 className="font-display mb-3 text-4xl leading-tight">Como você vai</h1>
      <p className="mb-8 text-texto-2">{carro ? `Hoje você está no ${carro}. Salvando outro jeito, você sai do carro.` : "Vai de carro? Volte e escolha um com vaga."}</p>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!validacao.success) return;
          const dados = opcao === "nao_sei" ? null : { modo: opcao, comprada: opcao === "passagem" && comprada, detalhe: validacao.data || null };
          salvar.mutate(dados, { onSuccess: () => void navigate({ to: "/viagens/$id/carros", params: { id: viagemId } }) });
        }}
        className="flex flex-col gap-6"
      >
        <Pilulas rotulo="Vou de" opcoes={OPCOES_TRANSPORTE} valor={opcao} aoMudar={setOpcao} />
        {opcao === "passagem" ? <Marcar rotulo="Já comprei a passagem" valor={comprada} aoMudar={setComprada} /> : null}
        {opcao !== "nao_sei" ? (
          <Campo
            rotulo="Detalhe (opcional)"
            placeholder={opcao === "passagem" ? "Ônibus das 22h, chega 6h" : "Vou de moto"}
            maxLength={80}
            value={detalhe}
            onChange={(e) => setDetalhe(e.target.value)}
            erro={validacao.success ? undefined : validacao.error.issues[0]?.message}
          />
        ) : null}
        <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
        <Button type="submit" tamanho="grande" disabled={salvar.isPending}>
          Salvar
        </Button>
      </form>
    </>
  );
}
