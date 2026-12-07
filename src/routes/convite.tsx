import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Campo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { extrairCodigo } from "@/lib/convite";

export const Route = createFileRoute("/convite")({
  component: () => (
    <AreaLogada>
      <TenhoConvite />
    </AreaLogada>
  ),
});

/** "Tenho um convite": cola o link ou digita o código. */
function TenhoConvite() {
  const navigate = useNavigate();
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | undefined>();

  function ver() {
    const codigo = extrairCodigo(texto);
    if (!codigo) return setErro("O código tem 8 letras e números, como VJ7K-2MPQ. Ou cole o link inteiro.");
    void navigate({ to: "/c/$codigo", params: { codigo } });
  }

  return (
    <Pagina>
      <Voltar to="/viagens" rotulo="Suas viagens" />
      <h1 className="font-display mb-3 text-4xl leading-tight">Tenho um convite</h1>
      <p className="mb-8 text-lg text-texto-2">Cole o link que mandaram no grupo, ou digite o código.</p>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          ver();
        }}
      >
        <Campo
          rotulo="Link ou código"
          placeholder="viajuntoapp.com.br/c/… ou VJ7K-2MPQ"
          autoCapitalize="characters"
          autoComplete="off"
          autoFocus
          value={texto}
          erro={erro}
          onChange={(e) => {
            setTexto(e.target.value);
            setErro(undefined);
          }}
        />
        <Button type="submit" tamanho="grande" disabled={!texto.trim()}>
          Ver convite
        </Button>
      </form>
    </Pagina>
  );
}
