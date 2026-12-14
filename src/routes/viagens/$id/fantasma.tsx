import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Link2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Campo, Carregando, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { ErroOuPlano } from "@/features/viagens/planos";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useCriarFantasma, useEditarFantasma, useJuntarFantasma, useViagem } from "@/lib/consultas";
import { errosDe, esquemaFantasma } from "@/lib/esquemas";
import type { Membro } from "@/lib/tipos";

/**
 * Quem ainda não tem conta (2.1): quem organiza põe na viagem só com o nome (e o e-mail, se souber).
 * `?usuarioId=` edita e junta à conta de quem já entrou. Igual ao app.
 */
export const Route = createFileRoute("/viagens/$id/fantasma")({
  validateSearch: z.object({ usuarioId: z.string().optional().catch(undefined) }),
  component: () => (
    <AreaLogada>
      <TelaFantasma />
    </AreaLogada>
  ),
});

function TelaFantasma() {
  const { id } = Route.useParams();
  const { usuarioId } = Route.useSearch();
  const viagem = useViagem(id);
  const m = usuarioId ? viagem.data?.membros.find((x) => x.id === usuarioId && x.fantasma) : undefined;
  return (
    <Pagina>
      <Voltar to="/viagens/$id" params={{ id }} rotulo="Voltar para a viagem" />
      {viagem.isError ? (
        <Aviso>{mensagemErro(viagem.error)}</Aviso>
      ) : !viagem.data ? (
        <Carregando />
      ) : usuarioId && !m ? (
        <Aviso>Essa pessoa já tem conta ou não está mais na viagem.</Aviso>
      ) : (
        <Formulario key={usuarioId ?? "novo"} viagemId={id} fantasma={m} contas={viagem.data.membros.filter((x) => !x.fantasma && !x.bloqueado)} />
      )}
    </Pagina>
  );
}

function Formulario({ viagemId, fantasma, contas }: { viagemId: string; fantasma?: Membro; contas: Membro[] }) {
  const navigate = useNavigate();
  const [nome, setNome] = useState(fantasma?.nome ?? "");
  const [email, setEmail] = useState(fantasma?.email ?? "");
  const [erros, setErros] = useState<Record<string, string>>({});
  const criar = useCriarFantasma(viagemId);
  const editar = useEditarFantasma(viagemId, fantasma?.id ?? "");
  const juntar = useJuntarFantasma(viagemId, fantasma?.id ?? "");
  const salvar = fantasma ? editar : criar;
  const voltar = () => void navigate({ to: "/viagens/$id", params: { id: viagemId } });

  return (
    <>
      <h1 className="font-display mb-3 text-4xl leading-tight">{fantasma ? "Quem não tem conta" : "Ainda não baixou o app?"}</h1>
      {fantasma ? null : (
        <p className="mb-8 text-texto-2">Ponha a pessoa na viagem só com o nome. Ela entra nas contas e nas votações, e você cuida por ela até ela chegar.</p>
      )}
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const r = esquemaFantasma.safeParse({ nome, email });
          if (!r.success) return setErros(errosDe(r));
          setErros({});
          salvar.mutate({ nome: r.data.nome, email: r.data.email || null }, { onSuccess: voltar });
        }}
        className="flex max-w-xl flex-col gap-6"
      >
        <Campo rotulo="Nome" placeholder="Como a galera chama" maxLength={40} value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} autoFocus={!fantasma} />
        <div>
          <Campo rotulo="E-mail (opcional)" type="email" placeholder="nome@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.email} />
          <p className="mt-2 text-sm text-texto-3">Com o e-mail, quando a pessoa entrar no app com ele, ela já assume o lugar. Se ela já tem conta, entra direto na viagem.</p>
        </div>
        {salvar.error ? <ErroOuPlano erro={salvar.error} viagemId={viagemId} /> : null}
        <Button type="submit" disabled={salvar.isPending} className="self-start">
          {fantasma ? "Salvar" : "Pôr na viagem"}
        </Button>
      </form>

      {fantasma && contas.length ? (
        <section className="mt-10 max-w-xl">
          <h2 className="mb-1 text-xl font-bold">Já entrou no app?</h2>
          <p className="mb-4 text-texto-3">Se {fantasma.nome} entrou com outro e-mail, escolha a conta. Tudo passa para ela.</p>
          <ul className="flex flex-col gap-3">
            {contas.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-3xl border border-borda bg-white p-3">
                <Avatar nome={c.nome} foto={c.foto} />
                <span className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]">
                  {c.nome}
                  {c.voce ? <span className="text-texto-3"> (você)</span> : null}
                </span>
                <Confirmar
                  titulo={`Juntar ${fantasma.nome} a ${c.nome}?`}
                  texto={`Tudo o que está no nome de ${fantasma.nome} (despesas, Pix, carros, votos) passa para a conta de ${c.nome}. Não dá para desfazer.`}
                  confirmar="Juntar"
                  aoConfirmar={() => juntar.mutate(c.id, { onSuccess: voltar })}
                  gatilho={
                    <Button variant="contorno" tamanho="pequeno" disabled={juntar.isPending} aria-label={`Juntar a ${c.nome}`}>
                      <Link2 aria-hidden /> Juntar
                    </Button>
                  }
                />
              </li>
            ))}
          </ul>
          {juntar.error ? <div className="mt-4"><Aviso>{mensagemErro(juntar.error)}</Aviso></div> : null}
        </section>
      ) : null}
    </>
  );
}
