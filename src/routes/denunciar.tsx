import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { Check, ShieldCheck } from "lucide-react";
import { useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Pagina } from "@/components/layout";
import { Aviso } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { MensagemErro } from "@/components/ui/input";
import { AreaLogada } from "@/features/conta/area-logada";
import { mensagemErro } from "@/lib/api";
import { useBloquear, useDenunciar } from "@/lib/consultas";
import { esquemaDenuncia, MOTIVOS_DENUNCIA, type FormDenuncia } from "@/lib/esquemas";
import { cn } from "@/lib/utils";

const busca = z.object({
  alvo: z.enum(["viagem", "membro", "foto"]).catch("viagem"),
  viagemId: z.string().optional().catch(undefined),
  usuarioId: z.string().optional().catch(undefined),
  fotoId: z.string().optional().catch(undefined),
  codigo: z.string().optional().catch(undefined),
  nome: z.string().optional().catch(undefined),
});

/** Denúncia de uma viagem (pelo id ou pelo convite), de uma pessoa da viagem ou de uma foto (1.7). Igual ao app. */
export const Route = createFileRoute("/denunciar")({
  validateSearch: busca,
  component: () => (
    <AreaLogada>
      <Denunciar />
    </AreaLogada>
  ),
});

function Denunciar() {
  const p = Route.useSearch();
  const router = useRouter();
  const foto = p.alvo === "foto";
  // Na foto, `usuarioId` e `nome` são de quem enviou (para oferecer o bloqueio).
  const pessoa = p.alvo === "membro" || foto;
  const navegar = useNavigate();
  const denunciar = useDenunciar();
  const bloquear = useBloquear();
  const idDetalhe = useId();
  const form = useForm<FormDenuncia>({ resolver: zodResolver(esquemaDenuncia), defaultValues: { detalhe: "" } });
  // Da foto denunciada (que sumiu), volta direto para a galeria.
  const voltar = () => (foto && p.viagemId ? void navegar({ to: "/viagens/$id/galeria", params: { id: p.viagemId } }) : router.history.back());

  function enviar(d: FormDenuncia) {
    denunciar.mutate({
      alvo: foto ? "foto" : pessoa ? "membro" : "viagem",
      viagemId: p.viagemId || undefined,
      usuarioId: p.alvo === "membro" ? p.usuarioId : undefined,
      fotoId: foto ? p.fotoId : undefined,
      codigo: p.codigo || undefined,
      motivo: d.motivo,
      detalhe: d.detalhe || undefined,
    });
  }

  if (denunciar.isSuccess)
    return (
      <Pagina>
        <div className="mx-auto flex max-w-lg flex-col items-center gap-4 text-center">
          <ShieldCheck aria-hidden className="size-14 text-piscina" />
          <h1 className="font-display text-4xl leading-tight">Denúncia enviada</h1>
          <p className="text-texto-2">
            Obrigado por avisar. A gente analisa em até 24 horas e, se for o caso, remove o conteúdo ou a conta. {foto ? "A foto já sumiu da sua galeria. " : ""}Quem você denunciou não fica sabendo.
          </p>
          {pessoa && p.usuarioId ? (
            bloquear.isSuccess ? (
              <p className="font-semibold">Bloqueio feito. Você pode desfazer no seu perfil.</p>
            ) : (
              <Button variant="perigo" disabled={bloquear.isPending} onClick={() => bloquear.mutate(p.usuarioId!)}>
                Bloquear {p.nome ?? "essa pessoa"} também
              </Button>
            )
          ) : null}
          {bloquear.isError ? <Aviso>{mensagemErro(bloquear.error)}</Aviso> : null}
          <Button variant="grafite" onClick={voltar}>
            Voltar
          </Button>
        </div>
      </Pagina>
    );

  const erros = form.formState.errors;
  return (
    <Pagina>
      <form noValidate onSubmit={form.handleSubmit(enviar)} className="mx-auto flex max-w-lg flex-col gap-5">
        <div>
          <p className="mb-1 font-semibold text-texto-3">{foto ? "Denunciar foto" : pessoa ? "Denunciar pessoa" : "Denunciar viagem"}</p>
          <h1 className="font-display text-4xl leading-tight">O que está errado?</h1>
          {p.nome ? <p className="mt-1 text-texto-2">{foto ? `Foto de ${p.nome}` : pessoa ? p.nome : `A viagem "${p.nome}"`}</p> : null}
        </div>

        <Controller
          control={form.control}
          name="motivo"
          render={({ field }) => (
            <div role="radiogroup" aria-label="Motivo" aria-invalid={!!erros.motivo} className="flex flex-col gap-2">
              {MOTIVOS_DENUNCIA.map((m) => {
                const marcado = field.value === m.valor;
                return (
                  <label
                    key={m.valor}
                    className={cn(
                      "flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border bg-white px-4 py-3 font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-grafite",
                      marcado ? "border-2 border-grafite" : "border-borda",
                    )}
                  >
                    <input type="radio" name="motivo" value={m.valor} checked={marcado} onChange={() => field.onChange(m.valor)} className="sr-only" />
                    <span className="flex-1">{m.titulo}</span>
                    <span
                      aria-hidden
                      className={cn("flex size-6 items-center justify-center rounded-full border-2", marcado ? "border-grafite bg-grafite text-areia" : "border-borda-forte")}
                    >
                      {marcado ? <Check className="size-4" strokeWidth={3} /> : null}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        />
        <Aviso>{erros.motivo?.message ?? null}</Aviso>

        <div>
          <label htmlFor={idDetalhe} className="mb-2 block font-bold text-grafite">
            Quer contar mais? (opcional)
          </label>
          <textarea
            id={idDetalhe}
            rows={4}
            maxLength={500}
            aria-invalid={!!erros.detalhe}
            className="w-full rounded-2xl border-[1.5px] border-borda-forte bg-white px-4 py-3 text-base text-grafite placeholder:text-texto-3 focus:border-grafite focus:outline-none aria-invalid:border-link"
            {...form.register("detalhe")}
          />
          <MensagemErro>{erros.detalhe?.message}</MensagemErro>
        </div>

        <Aviso>{denunciar.isError ? mensagemErro(denunciar.error) : null}</Aviso>
        <p className="text-sm text-texto-3">A denúncia é anônima para quem foi denunciado. A equipe do Viajunto analisa em até 24 horas.</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="submit" disabled={denunciar.isPending}>
            Enviar denúncia
          </Button>
          <Button type="button" variant="texto" onClick={voltar}>
            Cancelar
          </Button>
        </div>
      </form>
    </Pagina>
  );
}
