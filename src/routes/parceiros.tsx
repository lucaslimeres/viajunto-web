import { createFileRoute } from "@tanstack/react-router";
import { UserRoundPlus, X } from "lucide-react";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Avatar, Campo, Carregando, Confirmar, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useAdicionarParceiro, useParceiros, useTirarParceiro } from "@/lib/consultas";
import { errosDe, esquemaParceiro } from "@/lib/esquemas";
import { textoParceiro } from "@/lib/parceiros";

/**
 * Parceiros de viagem (2.1): quem já viajou com você entra sozinho, e dá para acrescentar alguém
 * (pelo e-mail de quem tem conta, ou só o nome de quem não tem). Igual ao app.
 */
export const Route = createFileRoute("/parceiros")({
  component: () => (
    <AreaLogada>
      <Parceiros />
    </AreaLogada>
  ),
});

function Parceiros() {
  const lista = useParceiros();
  const tirar = useTirarParceiro();
  const [abrir, setAbrir] = useState(false);
  return (
    <Pagina>
      <Voltar to="/perfil" rotulo="Seu perfil" />
      <h1 className="font-display mb-2 text-4xl leading-tight">Parceiros de viagem</h1>
      <p className="mb-6 text-texto-2">Quem viajou com você aparece aqui sozinho. Na próxima viagem, é só escolher quem vai.</p>
      {abrir ? (
        <NovoParceiro aoFechar={() => setAbrir(false)} />
      ) : (
        <Button variant="contorno" className="mb-6" onClick={() => setAbrir(true)}>
          <UserRoundPlus aria-hidden /> Acrescentar parceiro
        </Button>
      )}
      <Aviso>{lista.isError ? mensagemErro(lista.error) : tirar.isError ? mensagemErro(tirar.error) : null}</Aviso>
      {lista.isPending ? <Carregando /> : null}
      {lista.data?.length === 0 ? <p className="text-texto-3">Ainda ninguém por aqui. Depois da primeira viagem, a galera aparece.</p> : null}
      <ul className="flex flex-col gap-3">
        {lista.data?.map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-3xl border border-borda bg-white px-4 py-3">
            <Avatar nome={p.nome} foto={p.foto} />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold [overflow-wrap:anywhere]">{p.nome}</span>
              <span className="block text-sm text-texto-3 [overflow-wrap:anywhere]">{textoParceiro(p)}</span>
              {p.fantasma ? (
                <span className="mt-1 block">
                  <Selo tom="neutro">Sem conta</Selo>
                </span>
              ) : null}
            </span>
            <Confirmar
              titulo={`Tirar ${p.nome} dos parceiros?`}
              texto="A pessoa some da sua lista. As viagens que vocês fizeram juntos continuam iguais."
              confirmar="Tirar"
              aoConfirmar={() => tirar.mutate(p.id)}
              gatilho={
                <Button variant="texto" tamanho="pequeno" aria-label={`Tirar ${p.nome} dos parceiros`}>
                  <X aria-hidden />
                </Button>
              }
            />
          </li>
        ))}
      </ul>
    </Pagina>
  );
}

function NovoParceiro({ aoFechar }: { aoFechar: () => void }) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const adicionar = useAdicionarParceiro();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const r = esquemaParceiro.safeParse({ nome, email });
        if (!r.success) return setErros(errosDe(r));
        setErros({});
        adicionar.mutate({ ...(r.data.nome ? { nome: r.data.nome } : {}), ...(r.data.email ? { email: r.data.email } : {}) }, { onSuccess: aoFechar });
      }}
      className="mb-8 flex max-w-xl flex-col gap-5 rounded-3xl border border-borda bg-white p-5"
    >
      <h2 className="text-xl font-bold">Novo parceiro</h2>
      <div>
        <Campo rotulo="E-mail" type="email" placeholder="nome@exemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.email} />
        <p className="mt-2 text-sm text-texto-3">Se a pessoa já tem conta, é só o e-mail.</p>
      </div>
      <div>
        <Campo rotulo="Nome" placeholder="Como a galera chama" maxLength={40} value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} />
        <p className="mt-2 text-sm text-texto-3">Ainda não tem conta? Ponha o nome (e o e-mail, se souber).</p>
      </div>
      <Aviso>{adicionar.isError ? mensagemErro(adicionar.error) : null}</Aviso>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={adicionar.isPending}>
          Acrescentar
        </Button>
        <Button type="button" variant="texto" onClick={aoFechar}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
