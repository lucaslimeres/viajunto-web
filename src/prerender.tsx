// Build-time prerender of the public pages (scripts/prerender.mjs): crawlers and link
// previews read HTML that already has the text, instead of an empty SPA shell.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { prerenderToNodeStream } from "react-dom/static";
import { routeTree } from "./routeTree.gen";

interface Pagina {
  caminho: string;
  titulo: string;
  descricao: string;
}

/** Prerendered and listed in the sitemap. A new public content page goes here. */
export const PAGINAS: Pagina[] = [
  {
    caminho: "/",
    titulo: "Viajunto — a viagem do grupo, num lugar só",
    descricao:
      "Organize casa, carros e mercado, divida as contas sem briga com nota fiscal e Pix, crie desafios e votações e transforme as fotos de todo mundo num vídeo pronto para o Reels.",
  },
  {
    caminho: "/privacidade",
    titulo: "Política de privacidade — Viajunto",
    descricao: "O que o Viajunto coleta, para que usa e como você controla os seus dados, de acordo com a LGPD.",
  },
  {
    caminho: "/termos",
    titulo: "Termos de uso — Viajunto",
    descricao: "As regras para usar o Viajunto, o app de viagem em grupo.",
  },
  {
    caminho: "/excluir-conta",
    titulo: "Excluir a sua conta — Viajunto",
    descricao: "Como excluir a sua conta do Viajunto pelo app ou por e-mail, e o que acontece com os seus dados e viagens.",
  },
  {
    caminho: "/suporte",
    titulo: "Suporte — Viajunto",
    descricao: "Ajuda com o código de login, convites e a sua conta no Viajunto.",
  },
];

export async function listarPaginas(): Promise<Pagina[]> {
  return PAGINAS;
}

async function textoDoStream(stream: NodeJS.ReadableStream): Promise<string> {
  let html = "";
  for await (const parte of stream) html += typeof parte === "string" ? parte : Buffer.from(parte as Uint8Array).toString("utf8");
  return html;
}

export async function renderizar({ caminho }: Pagina): Promise<string> {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createRouter({ routeTree, context: { queryClient }, history: createMemoryHistory({ initialEntries: [caminho] }), isServer: true });
  await router.load();
  const { prelude } = await prerenderToNodeStream(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return textoDoStream(prelude);
}
