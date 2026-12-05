import { FormContato } from "@/features/contato";

/** Fim da landing: dúvidas, parcerias, imprensa. */
export function Contato() {
  return (
    <section id="contato" aria-labelledby="contato-titulo" className="scroll-mt-4">
      <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-24 sm:px-6">
        <div className="flex flex-col gap-3 text-center">
          <h2 id="contato-titulo" className="font-display text-4xl leading-[1.05] sm:text-[56px]">
            Fale com a gente
          </h2>
          <p className="text-lg text-balance text-texto-2">Dúvidas, parcerias, imprensa ou qualquer outro assunto. A gente responde por e-mail.</p>
        </div>
        <FormContato />
      </div>
    </section>
  );
}
