import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { useState } from "react";
import { Aviso, Campo, Carregando, Confirmar, Selo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { dataHora } from "@/features/admin/formatos";
import { Secao } from "@/features/admin/pecas";
import { mensagemErro } from "@/lib/api";
import { useAdicionarAdministrador, useAdministradores, useEuAdmin, useTirarAdministrador } from "@/lib/consultas";

/** Quem entra no painel. Os fixos vêm da variável `ADMINS` da API e só saem por lá. */
export const Route = createFileRoute("/admin/administradores")({ component: Administradores });

function Administradores() {
  const lista = useAdministradores();
  const eu = useEuAdmin();
  const adicionar = useAdicionarAdministrador();
  const tirar = useTirarAdministrador();
  const [email, setEmail] = useState("");
  const [adicionado, setAdicionado] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="font-display text-4xl leading-tight">Administradores</h1>

      <Secao titulo="Dar acesso">
        <form
          className="flex flex-col gap-4 rounded-3xl border border-borda bg-white p-5"
          onSubmit={(e) => {
            e.preventDefault();
            setAdicionado(null);
            if (!email.trim()) return;
            adicionar.mutate(email.trim(), {
              onSuccess: (u) => {
                setAdicionado(u.nome ?? u.email);
                setEmail("");
              },
            });
          }}
        >
          <p className="text-texto-2">A pessoa precisa já ter entrado no Viajunto uma vez. Ela passa a ver o painel e tudo o que está aqui, inclusive e-mails e compras.</p>
          <Campo rotulo="E-mail da conta" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@exemplo.com" />
          <Aviso>{adicionar.isError ? mensagemErro(adicionar.error) : null}</Aviso>
          {adicionado ? (
            <p role="status" className="rounded-2xl bg-piscina-claro px-5 py-3 font-semibold text-tinta-piscina">
              {adicionado} agora é administrador.
            </p>
          ) : null}
          <Button type="submit" variant="grafite" className="self-start" disabled={adicionar.isPending || !email.trim()}>
            <UserPlus aria-hidden /> Dar acesso
          </Button>
        </form>
      </Secao>

      <Secao titulo="Quem administra">
        <Aviso>{tirar.isError ? mensagemErro(tirar.error) : null}</Aviso>
        {lista.isError ? (
          <Aviso>{mensagemErro(lista.error)}</Aviso>
        ) : !lista.data ? (
          <Carregando />
        ) : (
          <ul className="flex flex-col divide-y divide-borda rounded-3xl border border-borda bg-white">
            {lista.data.administradores.map((a) => {
              const voce = !!a.id && a.id === eu.data?.id;
              return (
                <li key={a.email} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3">
                  <ShieldCheck aria-hidden className="size-5 shrink-0 text-texto-3" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex flex-wrap items-center gap-2 font-semibold">
                      {a.nome ?? (a.id ? "Sem nome" : "Ainda não entrou")}
                      {voce ? <Selo tom="coral">Você</Selo> : null}
                      {a.fixo ? <Selo tom="areia">Fixo</Selo> : null}
                    </span>
                    <span className="truncate text-sm text-texto-3">{a.email}</span>
                    {a.criadoEm ? (
                      <span className="text-sm text-texto-3">
                        Desde {dataHora(a.criadoEm)}
                        {a.criadoPor ? `, por ${a.criadoPor}` : ""}
                      </span>
                    ) : null}
                  </span>
                  {!a.fixo && !voce && a.id ? (
                    <Confirmar
                      titulo={`Tirar o acesso de ${a.nome ?? a.email}?`}
                      texto="A pessoa deixa de ver o painel na hora. Dá para dar o acesso de novo depois."
                      confirmar="Tirar acesso"
                      aoConfirmar={() => tirar.mutate(a.id!)}
                      gatilho={
                        <button type="button" aria-label={`Tirar o acesso de ${a.nome ?? a.email}`} className="inline-flex size-11 items-center justify-center rounded-full text-link hover:bg-coral-claro">
                          <Trash2 aria-hidden className="size-5" />
                        </button>
                      }
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Secao>
    </div>
  );
}
