import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Escolha } from "@/features/viagens/escolha";
import { CamposDaHospedagem } from "@/features/viagens/hospedagem";
import {
  CampoEndereco,
  type EnderecoEscolhido,
} from "@/features/viagens/lugares";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import {
  esquemaAcomodacao,
  MAX_PARCELAS,
  temLink,
  TIPOS_ACOMODACAO,
} from "@/lib/configuracao";
import {
  useAcomodacoes,
  useExcluirAcomodacao,
  useSalvarAcomodacao,
  useViagem,
} from "@/lib/consultas";
import { digitosParaValor } from "@/lib/dinheiro";
import {
  esquemaHospedagem,
  HOSPEDAGEM_VAZIA,
  paraDadosHospedagem,
  paraFormHospedagem,
  type FormHospedagem,
} from "@/lib/esquemas";
import type { Acomodacao, TipoAcomodacao } from "@/lib/tipos";

/** Adicionar ou editar a acomodação (só quem organiza). Igual ao app. */
export const Route = createFileRoute("/viagens/$id/acomodacao-editar")({
  validateSearch: z.object({
    acomodacaoId: z.string().optional().catch(undefined),
  }),
  component: () => (
    <AreaLogada>
      <TelaEditar />
    </AreaLogada>
  ),
});

function TelaEditar() {
  const { id } = Route.useParams();
  const { acomodacaoId } = Route.useSearch();
  const consulta = useAcomodacoes(id);
  const viagem = useViagem(id);
  const atual = acomodacaoId
    ? consulta.data?.acomodacoes.find((a) => a.id === acomodacaoId)
    : undefined;
  return (
    <Pagina>
      <Voltar
        to="/viagens/$id/acomodacao"
        params={{ id }}
        rotulo="Acomodação"
      />
      <h1 className="font-display mb-8 text-4xl leading-tight">
        {acomodacaoId ? "Editar acomodação" : "Nova acomodação"}
      </h1>
      {consulta.isError ? (
        <Aviso>{mensagemErro(consulta.error)}</Aviso>
      ) : !consulta.data || !viagem.data ? (
        <Carregando />
      ) : acomodacaoId && !atual ? (
        <Aviso>Essa acomodação não existe mais.</Aviso>
      ) : (
        <Formulario viagemId={id} atual={atual} ida={viagem.data.dataIda} />
      )}
    </Pagina>
  );
}

const soNumeros = (t: string) =>
  t.replace(/\D/g, "").replace(/^0+/, "").slice(0, 8);

function Formulario({
  viagemId,
  atual,
  ida,
}: {
  viagemId: string;
  atual?: Acomodacao;
  ida: string;
}) {
  const navigate = useNavigate();
  const salvar = useSalvarAcomodacao(viagemId);
  const excluir = useExcluirAcomodacao(viagemId);
  const [tipo, setTipo] = useState<TipoAcomodacao>(atual?.tipo ?? "pousada");
  const [nome, setNome] = useState(atual?.nome ?? "");
  const [endereco, setEndereco] = useState<EnderecoEscolhido | null>(null);
  const [complemento, setComplemento] = useState(atual?.complemento ?? "");
  const [link, setLink] = useState(atual?.link ?? "");
  const [digitos, setDigitos] = useState(
    atual?.aluguel?.valor ? String(atual.aluguel.valor) : "",
  );
  const [parcelado, setParcelado] = useState(
    (atual?.aluguel?.parcelas ?? 1) > 1,
  );
  const [parcelas, setParcelas] = useState(
    String(Math.max(atual?.aluguel?.parcelas ?? 2, 2)),
  );
  const [enviou, setEnviou] = useState(false);
  const info = useForm<FormHospedagem>({
    resolver: zodResolver(esquemaHospedagem),
    defaultValues: paraFormHospedagem(atual ?? HOSPEDAGEM_VAZIA),
  });

  const campos = esquemaAcomodacao.safeParse({ nome, complemento, link });
  const erroDe = (campo: string) =>
    enviou && !campos.success
      ? campos.error.issues.find((i) => i.path[0] === campo)?.message
      : undefined;
  const temEndereco = !!endereco || !!atual;
  const nParcelas = parcelado ? Number(parcelas) : 1;
  const erroParcelas =
    parcelado &&
    (!Number.isInteger(nParcelas) || nParcelas < 2 || nParcelas > MAX_PARCELAS)
      ? `Parcelado vai de 2 a ${MAX_PARCELAS} parcelas.`
      : undefined;
  const voltar = () =>
    void navigate({ to: "/viagens/$id/acomodacao", params: { id: viagemId } });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setEnviou(true);
        void info.handleSubmit((f) => {
          if (
            !campos.success ||
            !temEndereco ||
            (tipo === "casa_alugada" && erroParcelas)
          )
            return;
          salvar.mutate(
            {
              acomodacaoId: atual?.id,
              dados: {
                tipo,
                nome: campos.data.nome,
                ...(endereco
                  ? { lugarId: endereco.lugarId, sessao: endereco.sessao }
                  : {}),
                complemento: campos.data.complemento || null,
                link: temLink(tipo) ? campos.data.link || null : null,
                aluguelValor:
                  tipo === "casa_alugada" && digitos ? Number(digitos) : null,
                aluguelParcelas: tipo === "casa_alugada" ? nParcelas : 1,
                ...paraDadosHospedagem(f),
              },
            },
            { onSuccess: voltar },
          );
        })();
      }}
      className="flex flex-col gap-6"
    >
      <Escolha
        rotulo="Onde vocês vão ficar"
        opcoes={TIPOS_ACOMODACAO}
        valor={tipo}
        aoMudar={setTipo}
      />
      <Campo
        rotulo="Nome do lugar"
        placeholder={
          tipo === "casa_conhecido"
            ? "Ex.: Casa da tia Lu"
            : tipo === "casa_alugada"
              ? "Ex.: Casa da praia"
              : "Ex.: Pousada do Mar"
        }
        maxLength={80}
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        erro={erroDe("nome")}
      />
      <CampoEndereco
        inicial={atual?.endereco ?? ""}
        aoEscolher={setEndereco}
        erro={
          enviou && !temEndereco ? "Escolha o endereço na lista." : undefined
        }
      />
      <Campo
        rotulo="Complemento (opcional)"
        placeholder="Apto, bloco, quarto"
        maxLength={80}
        value={complemento}
        onChange={(e) => setComplemento(e.target.value)}
        erro={erroDe("complemento")}
      />
      {temLink(tipo) ? (
        <Campo
          rotulo="Link (opcional)"
          placeholder="Site do lugar, Airbnb, Booking…"
          type="url"
          inputMode="url"
          maxLength={500}
          value={link}
          onChange={(e) => setLink(e.target.value)}
          erro={erroDe("link")}
        />
      ) : null}
      {tipo === "casa_alugada" ? (
        <fieldset className="flex flex-col gap-4 rounded-3xl border border-borda bg-white p-5">
          <legend className="px-1 font-bold">Aluguel</legend>
          <Campo
            rotulo="Valor total do aluguel (R$)"
            placeholder="0,00"
            inputMode="numeric"
            value={digitosParaValor(digitos)}
            onChange={(e) => setDigitos(soNumeros(e.target.value))}
            className="[&_input]:text-2xl [&_input]:font-bold"
          />
          <p className="-mt-2 text-sm text-texto-3">
            A parte de cada um a gente calcula. Pode deixar em branco e
            preencher depois.
          </p>
          <Escolha
            rotulo="Pagamento"
            opcoes={[
              { valor: "vista", titulo: "À vista" },
              { valor: "parcelado", titulo: "Parcelado" },
            ]}
            valor={parcelado ? "parcelado" : "vista"}
            aoMudar={(v) => setParcelado(v === "parcelado")}
          />
          {parcelado ? (
            <Campo
              rotulo="Em quantas parcelas"
              type="number"
              inputMode="numeric"
              min={2}
              max={MAX_PARCELAS}
              value={parcelas}
              onChange={(e) => setParcelas(e.target.value)}
              erro={enviou ? erroParcelas : undefined}
            />
          ) : null}
        </fieldset>
      ) : null}
      <hr className="border-borda" />
      <CamposDaHospedagem form={info} ida={ida} />
      <Aviso>
        {salvar.isError
          ? mensagemErro(salvar.error)
          : excluir.isError
            ? mensagemErro(excluir.error)
            : null}
      </Aviso>
      <Button type="submit" tamanho="grande" disabled={salvar.isPending}>
        {salvar.isPending ? "Salvando…" : "Salvar"}
      </Button>
      {atual ? (
        <Confirmar
          titulo="Tirar essa acomodação?"
          texto={`"${atual.nome}" sai da viagem, com as reservas e os pagamentos marcados.`}
          confirmar="Tirar"
          aoConfirmar={() => excluir.mutate(atual.id, { onSuccess: voltar })}
          gatilho={
            <Button
              type="button"
              variant="perigo"
              tamanho="grande"
              disabled={excluir.isPending}
            >
              Tirar acomodação
            </Button>
          }
        />
      ) : null}
    </form>
  );
}
