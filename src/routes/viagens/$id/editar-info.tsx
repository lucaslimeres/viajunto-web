import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus, X } from "lucide-react";
import type { ReactNode } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useInfo, useSalvarInfo, useViagem } from "@/lib/consultas";
import { esquemaInfo, paraDadosInfo, paraFormInfo, type FormInfo } from "@/lib/esquemas";
import type { InfoViagem } from "@/lib/tipos";

export const Route = createFileRoute("/viagens/$id/editar-info")({
  component: () => (
    <AreaLogada>
      <EditarInfo />
    </AreaLogada>
  ),
});

function EditarInfo() {
  const { id } = Route.useParams();
  const info = useInfo(id);
  const viagem = useViagem(id);
  const erro = info.error ?? viagem.error;
  if (erro)
    return (
      <Pagina>
        <Voltar to="/viagens/$id/info" params={{ id }} rotulo="Informações" />
        <Aviso>{mensagemErro(erro)}</Aviso>
      </Pagina>
    );
  if (!info.data || !viagem.data) return <Carregando />;
  return <Formulario id={id} info={info.data} ida={viagem.data.dataIda} />;
}

function Formulario({ id, info, ida }: { id: string; info: InfoViagem; ida: string }) {
  const navigate = useNavigate();
  const salvar = useSalvarInfo(id);
  const form = useForm<FormInfo>({ resolver: zodResolver(esquemaInfo), defaultValues: paraFormInfo(info) });
  const regras = useFieldArray({ control: form.control, name: "regras" });
  const destaques = useFieldArray({ control: form.control, name: "destaques" });
  const contatos = useFieldArray({ control: form.control, name: "contatos" });
  const e = form.formState.errors;
  const r = form.register;

  return (
    <Pagina>
      <Voltar to="/viagens/$id/info" params={{ id }} rotulo="Informações" />
      <h1 className="font-display mb-2 text-4xl leading-tight">O que a galera precisa saber?</h1>
      <p className="mb-8 text-texto-2">Tudo é opcional. Todo mundo da viagem vê, inclusive a senha do Wi-Fi.</p>

      <form
        noValidate
        onSubmit={form.handleSubmit((f) => salvar.mutate(paraDadosInfo(f), { onSuccess: () => void navigate({ to: "/viagens/$id/info", params: { id } }) }))}
        className="flex flex-col gap-10"
      >
        <Secao titulo="Endereço">
          <Campo rotulo="Endereço" placeholder="Rua, número" maxLength={200} erro={e.endereco?.message} {...r("endereco")} />
          <Campo rotulo="Bairro, cidade ou ponto de referência" maxLength={120} erro={e.enderecoDetalhe?.message} {...r("enderecoDetalhe")} />
        </Secao>

        {(["checkIn", "checkOut"] as const).map((q) => (
          <Secao key={q} titulo={q === "checkIn" ? "Check-in" : "Check-out"}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo rotulo="Dia" type="date" min={ida} {...r(`${q}Data`)} />
              <Campo rotulo="Hora" type="time" erro={e[`${q}Hora`]?.message} {...r(`${q}Hora`)} />
            </div>
            <Campo
              rotulo="Observação"
              placeholder={q === "checkIn" ? "Chave com o caseiro" : "Deixar a chave na caixa"}
              maxLength={80}
              erro={e[`${q}Nota`]?.message}
              {...r(`${q}Nota`)}
            />
          </Secao>
        ))}

        <Secao titulo="Wi-Fi">
          <div className="grid gap-5 sm:grid-cols-2">
            <Campo rotulo="Nome da rede" maxLength={60} erro={e.wifiRede?.message} {...r("wifiRede")} />
            <Campo rotulo="Senha" maxLength={60} erro={e.wifiSenha?.message} {...r("wifiSenha")} />
          </div>
        </Secao>

        <Secao titulo="Regras da casa" adicionar={regras.fields.length < 20 ? { rotulo: "Adicionar regra", aoClicar: () => regras.append({ texto: "" }) } : undefined}>
          {regras.fields.map((f, n) => (
            <Linha key={f.id} rotulo={`Tirar regra ${n + 1}`} aoTirar={() => regras.remove(n)}>
              <Campo rotulo={`Regra ${n + 1}`} placeholder="Som baixo depois das 2h" maxLength={60} erro={e.regras?.[n]?.texto?.message} {...r(`regras.${n}.texto`)} />
            </Linha>
          ))}
        </Secao>

        <Secao
          titulo="Outros cartões"
          ajuda="Para o que não tem campo: balsa, quartos, vaga na garagem…"
          adicionar={destaques.fields.length < 8 ? { rotulo: "Adicionar cartão", aoClicar: () => destaques.append({ titulo: "", valor: "", detalhe: "" }) } : undefined}
        >
          {destaques.fields.map((f, n) => (
            <Linha key={f.id} rotulo={`Tirar cartão ${n + 1}`} aoTirar={() => destaques.remove(n)}>
              <Campo rotulo="Título" placeholder="Balsa de ida" maxLength={30} erro={e.destaques?.[n]?.titulo?.message} {...r(`destaques.${n}.titulo`)} />
              <Campo rotulo="Texto" placeholder="Sáb 6, 9h30" maxLength={40} erro={e.destaques?.[n]?.valor?.message} {...r(`destaques.${n}.valor`)} />
              <Campo rotulo="Detalhe" placeholder="3 carros reservados" maxLength={60} erro={e.destaques?.[n]?.detalhe?.message} {...r(`destaques.${n}.detalhe`)} />
            </Linha>
          ))}
        </Secao>

        <Secao
          titulo="Contatos"
          ajuda="Caseiro, anfitrião, motorista. Com telefone, aparece o botão do WhatsApp."
          adicionar={contatos.fields.length < 5 ? { rotulo: "Adicionar contato", aoClicar: () => contatos.append({ nome: "", descricao: "", telefone: "" }) } : undefined}
        >
          {contatos.fields.map((f, n) => (
            <Linha key={f.id} rotulo={`Tirar contato ${n + 1}`} aoTirar={() => contatos.remove(n)}>
              <Campo rotulo="Nome" placeholder="Marcos, caseiro" maxLength={40} erro={e.contatos?.[n]?.nome?.message} {...r(`contatos.${n}.nome`)} />
              <Campo rotulo="Para quê" placeholder="Dúvidas sobre a casa" maxLength={80} erro={e.contatos?.[n]?.descricao?.message} {...r(`contatos.${n}.descricao`)} />
              <Campo rotulo="Telefone" type="tel" placeholder="(12) 99999-0000" maxLength={20} erro={e.contatos?.[n]?.telefone?.message} {...r(`contatos.${n}.telefone`)} />
            </Linha>
          ))}
        </Secao>

        <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
        <Button type="submit" tamanho="grande" disabled={salvar.isPending}>
          {salvar.isPending ? "Salvando…" : "Salvar informações"}
        </Button>
      </form>
    </Pagina>
  );
}

function Secao({ titulo, ajuda, adicionar, children }: { titulo: string; ajuda?: string; adicionar?: { rotulo: string; aoClicar: () => void }; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-1 text-xl font-bold">{titulo}</legend>
      {ajuda ? <p className="-mt-2 text-sm text-texto-3">{ajuda}</p> : null}
      {children}
      {adicionar ? (
        <Button type="button" variant="contorno" tamanho="pequeno" className="self-start" onClick={adicionar.aoClicar}>
          <Plus aria-hidden /> {adicionar.rotulo}
        </Button>
      ) : null}
    </fieldset>
  );
}

function Linha({ rotulo, aoTirar, children }: { rotulo: string; aoTirar: () => void; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-3xl border border-borda bg-white p-4">
      <div className="flex flex-1 flex-col gap-4">{children}</div>
      <button type="button" aria-label={rotulo} onClick={aoTirar} className="inline-flex size-11 items-center justify-center rounded-full text-texto-3 hover:bg-areia">
        <X aria-hidden className="size-5" />
      </button>
    </div>
  );
}
