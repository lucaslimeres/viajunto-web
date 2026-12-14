import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { MensagemErro } from "@/components/ui/input";
import { AreaLogada } from "@/features/conta/area-logada";
import { Pilulas } from "@/features/viagens/contas";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useCompras, useExcluirItemCompra, useSalvarItemCompra, useViagem } from "@/lib/consultas";
import { errosDe, esquemaItemCompra } from "@/lib/esquemas";
import type { ItemCompra, Membro } from "@/lib/tipos";

/** Novo item da lista de compras (sem `itemId`) ou editar um. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/item")({
  validateSearch: z.object({ itemId: z.string().optional().catch(undefined) }),
  component: () => (
    <AreaLogada>
      <TelaItem />
    </AreaLogada>
  ),
});

function TelaItem() {
  const { id } = Route.useParams();
  const { itemId } = Route.useSearch();
  const viagem = useViagem(id);
  const compras = useCompras(id);
  const erro = viagem.error ?? compras.error;
  const item = itemId ? compras.data?.itens.find((i) => i.id === itemId) : undefined;
  return (
    <Pagina>
      <Voltar to="/viagens/$id/compras" params={{ id }} rotulo="Lista de compras" />
      {erro ? (
        <Aviso>{mensagemErro(erro)}</Aviso>
      ) : !viagem.data || !compras.data ? (
        <Carregando />
      ) : itemId && !item ? (
        <Aviso>Esse item não está mais na lista.</Aviso>
      ) : (
        <Formulario key={itemId ?? "novo"} viagemId={id} membros={viagem.data.membros} item={item} />
      )}
    </Pagina>
  );
}

const NINGUEM = "";

function Formulario({ viagemId, membros, item }: { viagemId: string; membros: Membro[]; item?: ItemCompra }) {
  const navigate = useNavigate();
  const salvar = useSalvarItemCompra(viagemId, item?.id);
  const excluir = useExcluirItemCompra(viagemId);
  const [nome, setNome] = useState(item?.nome ?? "");
  const [quantidade, setQuantidade] = useState(item?.quantidade ?? "");
  const [responsavel, setResponsavel] = useState(item?.responsavel?.id ?? NINGUEM);
  const [observacao, setObservacao] = useState(item?.observacao ?? "");
  const idObservacao = useId();
  const [enviou, setEnviou] = useState(false);
  const validacao = esquemaItemCompra.safeParse({ nome, quantidade, observacao });
  const erros = enviou ? errosDe(validacao) : {};
  const pessoas = [
    { valor: NINGUEM, titulo: "Ninguém ainda" },
    ...membros.filter((m) => !m.bloqueado || m.id === responsavel).map((m) => ({ valor: m.id, titulo: m.voce ? "Você" : m.nome })),
  ];
  const voltar = () => void navigate({ to: "/viagens/$id/compras", params: { id: viagemId } });

  return (
    <>
      <h1 className="font-display mb-8 text-4xl leading-tight">{item ? "Editar item" : "Novo item"}</h1>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setEnviou(true);
          if (!validacao.success) return;
          salvar.mutate({ nome: validacao.data.nome, quantidade: validacao.data.quantidade || null, responsavelId: responsavel || null, observacao: validacao.data.observacao || null }, { onSuccess: voltar });
        }}
        className="flex flex-col gap-6"
      >
        <Campo rotulo="O que comprar" placeholder="Carvão" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} autoFocus={!item} />
        <Campo rotulo="Quantidade (opcional)" placeholder="2 sacos" maxLength={30} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} erro={erros.quantidade} />
        <Pilulas rotulo="Quem fica com isso" opcoes={pessoas} valor={responsavel} aoMudar={setResponsavel} />
        <div>
          <label htmlFor={idObservacao} className="mb-2 block font-bold text-grafite">
            Observações (opcional)
          </label>
          <textarea
            id={idObservacao}
            rows={3}
            maxLength={200}
            placeholder="Marca, tamanho, sem lactose…"
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            aria-invalid={!!erros.observacao}
            aria-describedby={erros.observacao ? `${idObservacao}-erro` : undefined}
            className="w-full rounded-2xl border-[1.5px] border-borda-forte bg-white px-4 py-3 text-base text-grafite placeholder:text-texto-3 focus:border-grafite focus:outline-none aria-invalid:border-link"
          />
          <MensagemErro id={`${idObservacao}-erro`}>{erros.observacao}</MensagemErro>
        </div>
        <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
        <Button type="submit" tamanho="grande" disabled={salvar.isPending}>
          {item ? "Salvar item" : "Adicionar à lista"}
        </Button>
      </form>
      {item ? (
        <div className="mt-6 flex flex-col items-center">
          <Confirmar
            titulo={`Tirar ${item.nome} da lista?`}
            texto="Some da lista de todo mundo."
            confirmar="Tirar"
            aoConfirmar={() => excluir.mutate(item.id, { onSuccess: voltar })}
            gatilho={<Button variant="texto">Tirar da lista</Button>}
          />
          <Aviso>{excluir.isError ? mensagemErro(excluir.error) : null}</Aviso>
        </div>
      ) : null}
    </>
  );
}
