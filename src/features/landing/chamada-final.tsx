import { FormListaDeEspera } from "@/features/lista-de-espera";

export function ChamadaFinal() {
  return (
    <section id="lista" aria-labelledby="lista-titulo" className="scroll-mt-4">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-24 text-center sm:px-6">
        <h2 id="lista-titulo" className="font-display text-4xl leading-[1.05] sm:text-[56px]">
          Sua próxima viagem começa aqui.
        </h2>
        <p className="text-lg text-texto-2">Entre na lista e seja um dos primeiros grupos a testar.</p>
        <FormListaDeEspera />
      </div>
    </section>
  );
}
