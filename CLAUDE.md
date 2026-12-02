# Viajunto Web — Contexto do repo

> Soma com o contexto do projeto em
> [viajunto-contexto](https://github.com/UBEN-Technology/viajunto-contexto): produto em
> `docs/discovery.md`, decisões em `docs/decisoes.md`, marca em `docs/identidade-visual.md`
> e `marca/`, telas em `docs/prototipo.md`, e contratos da API em `docs/repositorios.md`.
> Este repo fica na conta pessoal do GitHub de propósito, para o deploy na Vercel.

## Stack

- **Base:** Vite 7, React 19 e TypeScript, com o TanStack Router (rotas por arquivo em
  `src/routes/`) e o TanStack Query.
- **Estilo:** Tailwind v4, com os tokens da marca em `src/styles.css`.
- **Componentes:** no estilo shadcn (`radix-ui` + `class-variance-authority`).
- **Formulários:** React Hook Form + Zod.
- **Testes:** Vitest + Testing Library, e Playwright nos e2e.

## Estrutura

- `src/routes/`: páginas.
  - Por enquanto só `index`, a landing.
  - `routeTree.gen.ts` é gerado pelo plugin do router. Não editar.
- `src/features/landing/`: seções da landing (hero, seções, planos e chamada final).
- `src/features/lista-de-espera.tsx`: formulário "Quero testar".
- `src/components/ui/`: botão e input. `logo.tsx` e `layout.tsx` têm o cabeçalho e o
  rodapé.
- `src/lib/`:
  - `api.ts`: cliente HTTP;
  - `tipos.ts`: contratos com a API;
  - `config.ts`: variáveis de ambiente;
  - `planos.ts` e `conteudo.ts`: textos e preços da landing.
- `public/`: arquivos da marca copiados do repo de contexto (logo do Canva):
  - `marca/*.svg` de `marca/logo/svg/`;
  - `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` e `icon-*.png` de `marca/icones/`;
  - `og-image-1200x630.png` de `marca/social/`.
  Não edite aqui: gere de novo no contexto e copie.

## Regras específicas do web

- **A API ainda não existe e a integração fica em aberto.**
  - Toda chamada passa por `lib/api.ts`, e todo contrato fica em `lib/tipos.ts`, igual à
    seção "API pendente" do contexto.
  - Nada de dado de servidor inventado no front.
  - Sem `VITE_API_URL`, `request` lança `ApiError` com o código `api_indisponivel`, e a
    tela diz que a função "abre em breve".
- **A API é a fonte da verdade** quando existir: o web não calcula saldo, divisão nem
  resultado de votação, só mostra o que a API devolve.
- **Planos e preços** ficam em `lib/planos.ts`, iguais à discovery. Se mudarem, atualize
  os dois lugares.
- **Marca:**
  - Use só as cores e fontes dos tokens (`styles.css`).
  - Coral na ação principal, azul piscina no dinheiro, amarelo em desafios e votações.
  - Sobre o coral e o amarelo, o texto é sempre escuro, nunca branco.
  - Botões são pílulas, com alvo de toque mínimo de 44 px.
  - Ícones do `lucide-react`, nunca emoji.
- **Páginas pré-renderizadas** (`src/prerender.tsx` + `scripts/prerender.mjs`, que rodam
  no `yarn build`): toda página nova de conteúdo público entra em `PAGINAS`.
- **Texto:** pt-BR, no tom da marca ("Bora?", "Contas zeradas! Amizade preservada.").

## Validar antes de subir

Rode `yarn lint`, `yarn build`, `yarn test` e `yarn test:e2e`. Os e2e não precisam da API:

- sem `VITE_API_URL`, testam o aviso de "abre em breve";
- com `VITE_API_URL`, simulam a resposta da API.

## Fluxo de branches

As branches são `feat/<assunto>` ou `fix/<assunto>`, criadas a partir da `main`. Quando
o trabalho termina, entra na `staging`. Só vai para a `main` depois que o Lucas aprovar os
testes em staging.
