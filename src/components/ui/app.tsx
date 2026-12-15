import { AlertDialog } from "radix-ui";
import { LoaderCircle } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Input, MensagemErro } from "./input";

// Mesmas cores e regras do Avatar do app (viajunto-mobile, componentes/ui.tsx).
const CORES_AVATAR = ["#FFB8A6", "#9FE0DC", "#FFE29A", "#D9D3EA"] as const;

const iniciais = (nome: string) =>
  nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

function corDoNome(nome: string) {
  let h = 0;
  for (const c of nome) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CORES_AVATAR[h % CORES_AVATAR.length];
}

/** A bolinha da pessoa: a foto de perfil, se tiver, ou as iniciais. Igual ao app. */
export function Avatar({ nome, tamanho = 40, foto, fundo }: { nome: string; tamanho?: number; foto?: string | null; fundo?: string }) {
  if (foto)
    return (
      <img
        src={foto}
        alt=""
        aria-hidden
        className="shrink-0 rounded-full object-cover"
        style={{ width: tamanho, height: tamanho, background: corDoNome(nome) }}
      />
    );
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-grafite"
      style={{ width: tamanho, height: tamanho, background: fundo ?? corDoNome(nome), fontSize: tamanho * 0.36 }}
    >
      {iniciais(nome)}
    </span>
  );
}

export function Selo({ children, tom = "sol" }: { children: ReactNode; tom?: "sol" | "sol-forte" | "coral" | "areia" | "piscina" | "neutro" }) {
  const cores = { sol: "bg-sol-claro text-[#5C4400]", "sol-forte": "bg-sol text-grafite", coral: "bg-coral-claro text-[#7A2412]", areia: "bg-areia text-tinta-coral", piscina: "bg-piscina-claro text-tinta-piscina", neutro: "bg-borda text-texto-2" }[tom];
  return <span className={cn("inline-flex rounded-full px-3 py-1 text-[13px] font-bold", cores)}>{children}</span>;
}

export function Carregando({ texto = "Carregando" }: { texto?: string }) {
  return (
    <div role="status" className="flex justify-center py-16">
      <LoaderCircle aria-hidden className="size-9 animate-spin text-coral" />
      <span className="sr-only">{texto}</span>
    </div>
  );
}

/** Campo com rótulo visível e erro ligado por aria-describedby. */
export function Campo({ rotulo, erro, className, ...props }: ComponentProps<"input"> & { rotulo: string; erro?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block font-bold text-grafite">
        {rotulo}
      </label>
      <Input id={id} aria-invalid={!!erro} aria-describedby={erro ? `${id}-erro` : undefined} {...props} />
      <MensagemErro id={`${id}-erro`}>{erro}</MensagemErro>
    </div>
  );
}

export function Aviso({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-2xl bg-coral-claro px-5 py-3 font-semibold text-[#7A2412]">
      {children}
    </p>
  );
}

/** Confirmação de ação que não dá para desfazer (sair, excluir, tirar alguém). */
export function Confirmar({
  gatilho,
  titulo,
  texto,
  confirmar,
  aoConfirmar,
}: {
  gatilho: ReactNode;
  titulo: string;
  texto: string;
  confirmar: string;
  aoConfirmar: () => void;
}) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>{gatilho}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-noite/50" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-h-[calc(100dvh-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-areia p-6 shadow-xl">
          <AlertDialog.Title className="font-display mb-3 text-2xl leading-tight">{titulo}</AlertDialog.Title>
          <AlertDialog.Description className="mb-6 text-texto-2">{texto}</AlertDialog.Description>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <AlertDialog.Cancel asChild>
              <Button variant="contorno">Cancelar</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button variant="perigo" onClick={aoConfirmar}>
                {confirmar}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

/** Como o `Confirmar`, com uma caixa de texto (motivo, resposta). Com `minimo`, o botão só libera com o texto. */
export function ConfirmarComTexto({
  gatilho,
  titulo,
  texto,
  rotulo,
  placeholder,
  confirmar,
  minimo = 0,
  tom = "perigo",
  aoConfirmar,
}: {
  gatilho: ReactNode;
  titulo: string;
  texto: string;
  rotulo: string;
  placeholder?: string;
  confirmar: string;
  minimo?: number;
  tom?: "perigo" | "grafite";
  aoConfirmar: (texto: string) => void;
}) {
  const id = useId();
  const [valor, setValor] = useState("");
  const falta = valor.trim().length < minimo;
  return (
    <AlertDialog.Root onOpenChange={(aberto) => !aberto && setValor("")}>
      <AlertDialog.Trigger asChild>{gatilho}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-noite/50" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-h-[calc(100dvh-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-areia p-6 shadow-xl">
          <AlertDialog.Title className="font-display mb-3 text-2xl leading-tight">{titulo}</AlertDialog.Title>
          <AlertDialog.Description className="mb-4 text-texto-2">{texto}</AlertDialog.Description>
          <label htmlFor={id} className="mb-2 block font-bold text-grafite">
            {rotulo}
          </label>
          <textarea
            id={id}
            rows={3}
            maxLength={500}
            value={valor}
            placeholder={placeholder}
            onChange={(e) => setValor(e.target.value)}
            className="mb-6 w-full rounded-2xl border-[1.5px] border-borda-forte bg-white px-4 py-3 text-base text-grafite placeholder:text-texto-3 focus:border-grafite focus:outline-none"
          />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <AlertDialog.Cancel asChild>
              <Button variant="contorno">Voltar</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button variant={tom} disabled={falta} onClick={() => aoConfirmar(valor.trim())}>
                {confirmar}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
