import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Minus, Plus, UserMinus, UserPlus } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Campo, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Marcar } from "@/features/viagens/contas";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useEntrarNoCarro, useExcluirCarro, useLogistica, useSairDoCarro, useSalvarCarro, useFotosDaGalera } from "@/lib/consultas";
import { errosDe, esquemaCarro, LUGARES_CARRO } from "@/lib/esquemas";
import type { Carro, Logistica } from "@/lib/tipos";

/** Oferecer um carro (sem `carroId`) ou mudar o carro, e pôr ou tirar gente dele. Igual ao app. */
export const Route = createFileRoute("/viagens/$id/carro")({
  validateSearch: z.object({ carroId: z.string().optional().catch(undefined) }),
  component: () => (
    <AreaLogada>
      <TelaCarro />
    </AreaLogada>
  ),
});

function TelaCarro() {
  const { id } = Route.useParams();
  const { carroId } = Route.useSearch();
  const logistica = useLogistica(id);
  const carro = carroId ? logistica.data?.carros.find((c) => c.id === carroId) : undefined;
  return (
    <Pagina>
      <Voltar to="/viagens/$id/carros" params={{ id }} rotulo="Carros" />
      {logistica.isError ? (
        <Aviso>{mensagemErro(logistica.error)}</Aviso>
      ) : !logistica.data ? (
        <Carregando />
      ) : carroId && !carro ? (
        <Aviso>Esse carro não existe mais.</Aviso>
      ) : (
        <Formulario key={carroId ?? "novo"} viagemId={id} carro={carro} logistica={logistica.data} />
      )}
    </Pagina>
  );
}

function Formulario({ viagemId, carro, logistica }: { viagemId: string; carro?: Carro; logistica: Logistica }) {
  const navigate = useNavigate();
  const salvar = useSalvarCarro(viagemId, carro?.id);
  const excluir = useExcluirCarro(viagemId);
  const [nome, setNome] = useState(carro?.nome ?? "");
  const [lugares, setLugares] = useState(carro?.lugares ?? 5);
  const [alugado, setAlugado] = useState(carro?.alugado ?? false);
  const [reservado, setReservado] = useState(carro?.reservado ?? false);
  const [saida, setSaida] = useState(carro?.saida ?? "");
  const [euDirijo, setEuDirijo] = useState(true);
  const [enviou, setEnviou] = useState(false);
  const validacao = esquemaCarro.safeParse({ nome, lugares, saida });
  const erros = enviou ? errosDe(validacao) : {};
  const minimo = Math.max(LUGARES_CARRO.min, carro?.ocupantes.length ?? 0);
  const voltar = () => void navigate({ to: "/viagens/$id/carros", params: { id: viagemId } });

  return (
    <>
      <h1 className="font-display mb-8 text-4xl leading-tight">{carro ? "Editar carro" : "Oferecer um carro"}</h1>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setEnviou(true);
          if (!validacao.success) return;
          const dados = { nome: validacao.data.nome, lugares, alugado, reservado: alugado && reservado, saida: validacao.data.saida || null };
          salvar.mutate(carro ? dados : { ...dados, euDirijo }, { onSuccess: voltar });
        }}
        className="flex flex-col gap-6"
      >
        <Campo rotulo="Nome do carro" placeholder="Carro da Ana" maxLength={40} value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} />
        <fieldset>
          <legend className="mb-2 font-bold">Lugares, contando quem dirige</legend>
          <div className="inline-flex items-center gap-3 rounded-full border border-borda-forte bg-white px-1">
            <button type="button" aria-label="Menos um lugar" disabled={lugares <= minimo} onClick={() => setLugares((n) => Math.max(minimo, n - 1))} className="inline-flex size-11 items-center justify-center rounded-full hover:bg-areia disabled:opacity-40">
              <Minus aria-hidden className="size-5" />
            </button>
            <output aria-live="polite" aria-label="Lugares" className="min-w-8 text-center text-2xl font-bold">
              {lugares}
            </output>
            <button type="button" aria-label="Mais um lugar" disabled={lugares >= LUGARES_CARRO.max} onClick={() => setLugares((n) => Math.min(LUGARES_CARRO.max, n + 1))} className="inline-flex size-11 items-center justify-center rounded-full hover:bg-areia disabled:opacity-40">
              <Plus aria-hidden className="size-5" />
            </button>
          </div>
          <Aviso>{erros.lugares ?? null}</Aviso>
        </fieldset>
        <div>
          <Marcar rotulo="É carro alugado" valor={alugado} aoMudar={setAlugado} />
          {alugado ? <Marcar rotulo="Já está reservado" valor={reservado} aoMudar={setReservado} /> : null}
        </div>
        <Campo rotulo="De onde sai (opcional)" placeholder="Metrô Vila Madalena, 7h" maxLength={80} value={saida} onChange={(e) => setSaida(e.target.value)} erro={erros.saida} />
        {!carro ? (
          <div>
            <Marcar rotulo="Eu dirijo" valor={euDirijo} aoMudar={setEuDirijo} />
            <p className="text-sm text-texto-3">{logistica.eu.carroId ? "Você sai do carro em que está agora." : "Você entra no carro como quem dirige."}</p>
          </div>
        ) : null}
        <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
        <Button type="submit" tamanho="grande" disabled={salvar.isPending}>
          {carro ? "Salvar carro" : "Oferecer carro"}
        </Button>
      </form>
      {carro ? (
        <>
          <QuemVai viagemId={viagemId} carro={carro} logistica={logistica} />
          <div className="mt-6 flex flex-col items-center">
            <Confirmar
              titulo={`Apagar ${carro.nome}?`}
              texto={carro.ocupantes.some((o) => !o.voce) ? "Quem está nele é avisado e volta para a lista de quem está sem carro." : "As vagas somem da lista."}
              confirmar="Apagar"
              aoConfirmar={() => excluir.mutate(carro.id, { onSuccess: voltar })}
              gatilho={<Button variant="texto">Apagar carro</Button>}
            />
            <Aviso>{excluir.isError ? mensagemErro(excluir.error) : null}</Aviso>
          </div>
        </>
      ) : null}
    </>
  );
}

/** Pôr e tirar gente do carro (quem dirige, quem ofereceu e quem organiza). */
function QuemVai({ viagemId, carro, logistica }: { viagemId: string; carro: Carro; logistica: Logistica }) {
  const fotoDe = useFotosDaGalera(viagemId);
  const entrar = useEntrarNoCarro(viagemId);
  const sair = useSairDoCarro(viagemId);
  const erro = entrar.error ?? sair.error;
  const linha = "flex items-center gap-3 rounded-2xl border border-borda bg-white py-1 pr-1 pl-3";
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-xl font-bold">
        Quem vai ({carro.ocupantes.length} de {carro.lugares})
      </h2>
      <ul className="flex flex-col gap-2">
        {carro.ocupantes.map((o) => (
          <li key={o.id} className={linha}>
            <Avatar nome={o.nome} tamanho={32} foto={fotoDe(o.id)} />
            <span className="flex-1 min-w-0 [overflow-wrap:anywhere] font-semibold">
              {o.voce ? "Você" : o.nome}
              {carro.motorista?.id === o.id ? <span className="font-normal text-texto-3"> · dirige</span> : null}
            </span>
            <button
              type="button"
              aria-label={`Tirar ${o.voce ? "você" : o.nome} do carro`}
              onClick={() => sair.mutate({ carroId: carro.id, usuarioId: o.id })}
              className="inline-flex size-11 items-center justify-center rounded-full text-erro hover:bg-coral-claro"
            >
              <UserMinus aria-hidden className="size-5" />
            </button>
          </li>
        ))}
      </ul>
      {carro.vagas && logistica.semCarro.length ? (
        <>
          <p className="mt-4 mb-2 text-sm text-texto-3">Ainda sem carro: toque para colocar nesse.</p>
          <ul className="flex flex-col gap-2">
            {logistica.semCarro.map((p) => (
              <li key={p.id} className={linha}>
                <Avatar nome={p.nome} tamanho={32} foto={fotoDe(p.id)} />
                <span className="flex-1 min-w-0 [overflow-wrap:anywhere] font-semibold">{p.voce ? "Você" : p.nome}</span>
                <button
                  type="button"
                  aria-label={`Colocar ${p.voce ? "você" : p.nome} no carro`}
                  onClick={() => entrar.mutate({ carroId: carro.id, ...(p.voce ? {} : { usuarioId: p.id }) })}
                  className="inline-flex size-11 items-center justify-center rounded-full hover:bg-areia"
                >
                  <UserPlus aria-hidden className="size-5" />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <Aviso>{erro ? mensagemErro(erro) : null}</Aviso>
    </section>
  );
}
