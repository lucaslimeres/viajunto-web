import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CalendarDays, MapPin } from "lucide-react";
import { useEffect } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Carregando } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { mensagemErro } from "@/lib/api";
import { armazenamento } from "@/lib/armazenamento";
import { useEntrarNaViagem, usePreviaConvite } from "@/lib/consultas";
import { extrairCodigo } from "@/lib/convite";
import { periodo } from "@/lib/datas";
import { useSessao } from "@/lib/sessao-contexto";

/**
 * Link de convite (viajuntoapp.com.br/c/CODIGO). É o mesmo link que o app abre: com o app
 * instalado no celular, abre lá; sem o app, a pessoa entra por aqui mesmo.
 */
export const Route = createFileRoute("/c/$codigo")({
  component: ConviteRecebido,
});

function ConviteRecebido() {
  const { codigo: bruto } = Route.useParams();
  const codigo = extrairCodigo(bruto);
  const navigate = useNavigate();
  const { estado, usuario } = useSessao();
  const previa = usePreviaConvite(codigo);
  const entrar = useEntrarNaViagem();

  // Voltou do login para cá: o convite pendente já cumpriu o papel.
  useEffect(() => {
    if (codigo && armazenamento.lerConvitePendente() === codigo) armazenamento.gravarConvitePendente(null);
  }, [codigo]);

  function aceitar() {
    if (!codigo) return;
    if (!usuario?.nome) {
      // Guarda o convite; depois do login (e do nome), o site traz a pessoa de volta.
      armazenamento.gravarConvitePendente(codigo);
      void navigate({ to: usuario ? "/nome" : "/entrar" });
      return;
    }
    entrar.mutate(codigo, { onSuccess: (r) => void navigate({ to: "/viagens/$id", params: { id: r.viagemId }, replace: true }) });
  }

  if (!codigo || previa.isError)
    return (
      <Pagina>
        <h1 className="font-display mb-4 text-4xl leading-tight">Convite inválido</h1>
        <Aviso>{previa.isError ? mensagemErro(previa.error) : "Esse link de convite não está completo."}</Aviso>
        <Button asChild variant="grafite" className="mt-6">
          <Link to="/">Ir para o início</Link>
        </Button>
      </Pagina>
    );
  if (!previa.data || estado === "carregando") return <Carregando />;

  const p = previa.data;
  const outros = p.totalMembros === 1 ? "1 pessoa já está no grupo" : `${p.totalMembros} pessoas já estão no grupo`;

  return (
    <Pagina>
      <div className="mx-auto max-w-lg overflow-hidden rounded-3xl border border-borda bg-white">
        <div className="bg-coral p-6 text-tinta-coral sm:p-8">
          <p className="mb-2 font-semibold">{p.organizador ? `${p.organizador} chamou você para` : "Você foi chamado para"}</p>
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">{p.viagem.nome}</h1>
        </div>
        <div className="flex flex-col gap-3 p-6 sm:p-8">
          <p className="flex items-center gap-2 font-semibold">
            <MapPin aria-hidden className="size-5 text-texto-3" /> {p.viagem.destino}
          </p>
          <p className="flex items-center gap-2 font-semibold">
            <CalendarDays aria-hidden className="size-5 text-texto-3" /> {periodo(p.viagem.dataIda, p.viagem.dataVolta)}
          </p>
          <p className="mb-3 text-texto-2">{outros}.</p>
          {entrar.isError ? <Aviso>{mensagemErro(entrar.error)}</Aviso> : null}
          <Button variant="grafite" tamanho="grande" disabled={entrar.isPending} onClick={aceitar}>
            {usuario?.nome ? "Entrar na viagem" : "Entrar para aceitar"}
          </Button>
          {!usuario ? <p className="text-center text-sm text-texto-3">Você entra com seu e-mail, sem senha.</p> : null}
          {usuario?.nome ? (
            <Button asChild variant="texto" className="self-center">
              <Link to="/denunciar" search={{ alvo: "viagem", codigo: p.codigo, nome: p.viagem.nome }}>
                Denunciar convite
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </Pagina>
  );
}
