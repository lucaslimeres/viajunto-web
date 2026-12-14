import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sino } from "@/features/notificacoes/sino";
import { useSessao } from "@/lib/sessao-contexto";
import { Logo } from "./logo";
import { Avatar } from "./ui/app";
import { Button } from "./ui/button";

const LINKS = [
  { hash: "como-funciona", rotulo: "Como funciona" },
  { hash: "funcoes", rotulo: "Funções" },
  { hash: "planos", rotulo: "Planos" },
  { hash: "duvidas", rotulo: "Dúvidas" },
];

export function Cabecalho() {
  const [aberto, setAberto] = useState(false);
  const fechar = () => setAberto(false);

  const links = LINKS.map((l) => (
    <Link key={l.hash} to="/" hash={l.hash} className="inline-flex min-h-11 items-center text-[15px] font-semibold text-grafite hover:text-link" onClick={fechar}>
      {l.rotulo}
    </Link>
  ));

  return (
    <header className="relative">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link to="/" aria-label="Viajunto — início" onClick={fechar}>
          <Logo className="h-10" />
        </Link>
        <nav className="hidden items-center gap-6 lg:gap-8 md:flex" aria-label="Principal">
          {links}
          <AcaoConta />
        </nav>
        <div className="flex items-center gap-2 md:hidden">
          <SinoDeQuemEntrou />
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-full md:hidden"
            aria-label={aberto ? "Fechar menu" : "Abrir menu"}
            aria-expanded={aberto}
            aria-controls="menu-celular"
            onClick={() => setAberto((v) => !v)}
          >
            {aberto ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
      </div>
      {aberto && (
        <nav id="menu-celular" className="flex flex-col gap-5 border-t border-borda bg-areia px-4 py-5 md:hidden" aria-label="Principal">
          {links}
          <AcaoConta aoClicar={fechar} />
        </nav>
      )}
    </header>
  );
}

/** No celular, o sino fica sempre à vista, ao lado do menu. */
function SinoDeQuemEntrou() {
  const { usuario } = useSessao();
  return usuario?.nome ? <Sino /> : null;
}

const RODAPE = [
  { to: "/suporte", rotulo: "Suporte" },
  { to: "/privacidade", rotulo: "Privacidade" },
  { to: "/termos", rotulo: "Termos" },
] as const;

/** Logado: atalho para as viagens e o perfil. Deslogado: "Entrar". */
function AcaoConta({ aoClicar }: { aoClicar?: () => void }) {
  const { estado, usuario } = useSessao();
  if (estado === "carregando") return <span className="h-11 w-28" aria-hidden />;
  if (!usuario?.nome)
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="contorno" tamanho="pequeno">
          <Link to={usuario ? "/nome" : "/entrar"} onClick={aoClicar}>
            Entrar
          </Link>
        </Button>
        <Button asChild tamanho="pequeno">
          <Link to="/" hash="baixar" onClick={aoClicar}>
            Baixar o app
          </Link>
        </Button>
      </div>
    );
  return (
    <div className="flex items-center gap-3">
      {aoClicar ? null : <Sino />}
      <Button asChild variant="grafite" tamanho="pequeno">
        <Link to="/viagens" onClick={aoClicar}>
          Minhas viagens
        </Link>
      </Button>
      <Link to="/perfil" aria-label="Seu perfil" onClick={aoClicar} className="inline-flex size-11 items-center justify-center rounded-full">
        <Avatar nome={usuario.nome} tamanho={40} foto={usuario.foto} />
      </Link>
    </div>
  );
}

export function Rodape() {
  return (
    <footer className="mt-10 bg-noite text-lavanda">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Logo versao="negativo" className="h-7" />
        <nav aria-label="Institucional" className="flex flex-wrap gap-x-5">
          {RODAPE.map((l) => (
            <Link key={l.to} to={l.to} className="inline-flex min-h-11 items-center font-semibold text-areia hover:text-sol">
              {l.rotulo}
            </Link>
          ))}
        </nav>
        <p>© {new Date().getFullYear()} Viajunto · UBEN Technology</p>
      </div>
    </footer>
  );
}

export function Pagina({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">{children}</main>;
}
