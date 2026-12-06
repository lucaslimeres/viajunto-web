import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ScanLine } from "lucide-react";
import { useState } from "react";
import { Pagina } from "@/components/layout";
import { Aviso, Campo } from "@/components/ui/app";
import { Button } from "@/components/ui/button";
import { AreaLogada } from "@/features/conta/area-logada";
import { Voltar } from "@/features/viagens/voltar";
import { ApiError, mensagemErro } from "@/lib/api";
import { useLerNota } from "@/lib/consultas";
import { ehLink } from "@/lib/nota";

/**
 * Ler a nota fiscal no site: sem câmera, a pessoa cola o link do QR Code ou digita a chave de acesso.
 * A leitura gratuita pela página da Sefaz é só do app (o navegador não deixa o site ler outra
 * página): aqui a API vai direto pela consulta paga.
 */
export const Route = createFileRoute("/viagens/$id/ler-nota")({
  component: () => (
    <AreaLogada>
      <TelaLerNota />
    </AreaLogada>
  ),
});

const SEM_LEITURA = "Não deu para buscar os itens agora. Tente de novo daqui a pouco ou leia o QR Code pelo app.";

function TelaLerNota() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const ler = useLerNota(id);
  const [texto, setTexto] = useState("");
  const [enviou, setEnviou] = useState(false);

  const limpo = texto.trim();
  const digitos = limpo.replace(/\D/g, "");
  const erroCampo = !limpo
    ? "Cole o link do QR Code ou digite a chave de acesso."
    : !ehLink(limpo) && digitos.length !== 44
      ? `A chave tem 44 números. ${digitos.length < 44 ? `Faltam ${44 - digitos.length}.` : "Tem número a mais."}`
      : undefined;
  const erroApi = ler.error instanceof ApiError && ler.error.codigo === "leitura_indisponivel" ? SEM_LEITURA : ler.isError ? mensagemErro(ler.error) : null;

  return (
    <Pagina>
      <Voltar to="/viagens/$id/contas" params={{ id }} rotulo="Contas" />
      <h1 className="font-display mb-3 text-4xl leading-tight">Ler nota fiscal</h1>
      <p className="mb-8 text-texto-3">
        No celular, o app lê o QR Code do cupom com a câmera. Aqui, cole o link que aparece ao ler o QR Code ou digite os 44 números da chave de acesso, embaixo dele.
      </p>
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          setEnviou(true);
          if (erroCampo) return;
          ler.mutate({ qrcode: ehLink(limpo) ? limpo : digitos }, { onSuccess: (nota) => void navigate({ to: "/viagens/$id/nota", params: { id }, search: { notaId: nota.id } }) });
        }}
      >
        <Campo
          rotulo="Link do QR Code ou chave de acesso"
          placeholder="https://www.nfce.fazenda.sp.gov.br/… ou 3526 1212 …"
          value={texto}
          maxLength={1000}
          onChange={(e) => setTexto(e.target.value)}
          erro={enviou ? erroCampo : undefined}
        />
        <Aviso>{erroApi}</Aviso>
        <Button type="submit" tamanho="grande" disabled={ler.isPending}>
          <ScanLine aria-hidden /> {ler.isPending ? "Buscando os itens…" : "Buscar a nota"}
        </Button>
      </form>
    </Pagina>
  );
}
