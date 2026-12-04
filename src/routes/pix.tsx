import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Campo, Confirmar } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Pilulas } from "@/features/viagens/contas";
import { Voltar } from "@/features/viagens/voltar";
import { mensagemErro } from "@/lib/api";
import { useSalvarPix } from "@/lib/consultas";
import { descreverPix } from "@/lib/dinheiro";
import { TIPOS_PIX } from "@/lib/esquemas";
import { useSessao } from "@/lib/sessao-contexto";
import type { TipoPix } from "@/lib/tipos";

/** Chave Pix para receber no acerto. Só quem deve para a pessoa vê. A API confere e normaliza. Igual ao app. */
export const Route = createFileRoute("/pix")({
  component: () => (
    <AreaLogada>
      <TelaPix />
    </AreaLogada>
  ),
});

const MODO_TECLADO = { "phone-pad": "tel", "number-pad": "numeric", "email-address": "email", default: "text" } as const;

function TelaPix() {
  const { usuario, atualizarUsuario } = useSessao();
  const navigate = useNavigate();
  const salvar = useSalvarPix();
  const [tipo, setTipo] = useState<TipoPix>(usuario?.pix?.tipo ?? "telefone");
  const [chave, setChave] = useState(usuario?.pix?.chave ?? "");
  const [enviou, setEnviou] = useState(false);
  const info = TIPOS_PIX.find((t) => t.valor === tipo)!;
  const vazia = !chave.trim();
  const pronto = {
    onSuccess: (u: Parameters<typeof atualizarUsuario>[0]) => {
      atualizarUsuario(u);
      void navigate({ to: "/perfil" });
    },
  };

  return (
    <Pagina>
      <Voltar to="/perfil" rotulo="Seu perfil" />
      <h1 className="font-display mb-3 text-4xl leading-tight">Pra galera te pagar</h1>
      <p className="mb-6 text-texto-2">No acerto, quem te deve recebe o Pix copia e cola pronto, com o valor certinho. Só quem te deve vê a chave.</p>
      {usuario?.pix ? <p className="mb-6 font-semibold">Agora: {descreverPix(usuario.pix)}</p> : null}
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setEnviou(true);
          if (!vazia) salvar.mutate({ tipo, chave: chave.trim() }, pronto);
        }}
        className="flex flex-col gap-6"
      >
        <Pilulas
          rotulo="Tipo de chave"
          opcoes={TIPOS_PIX}
          valor={tipo}
          aoMudar={(t) => {
            setTipo(t);
            setChave("");
          }}
        />
        <Campo
          rotulo={`Chave (${info.titulo})`}
          placeholder={info.exemplo}
          inputMode={MODO_TECLADO[info.teclado]}
          autoCapitalize="none"
          autoCorrect="off"
          maxLength={77}
          value={chave}
          onChange={(e) => setChave(e.target.value)}
          erro={enviou && vazia ? "Digite a chave." : undefined}
        />
        <Aviso>{salvar.isError ? mensagemErro(salvar.error) : null}</Aviso>
        <Button type="submit" variant="piscina" tamanho="grande" disabled={salvar.isPending}>
          Salvar chave Pix
        </Button>
      </form>
      {usuario?.pix ? (
        <div className="mt-6 flex justify-center">
          <Confirmar
            titulo="Tirar sua chave Pix?"
            texto="Quem te deve vai precisar pedir a chave no grupo."
            confirmar="Tirar"
            aoConfirmar={() => salvar.mutate(null, pronto)}
            gatilho={<Button variant="texto">Tirar minha chave</Button>}
          />
        </div>
      ) : null}
    </Pagina>
  );
}
