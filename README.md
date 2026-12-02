# Viajunto — Web

Site do Viajunto, o app para a viagem do grupo, num lugar só. Por enquanto o site tem só
a **landing page**: recursos, como funciona, desafios e vídeo com IA, planos e lista de
espera.

O produto, a marca e o protótipo ficam no repositório de contexto,
[viajunto-contexto](https://github.com/UBEN-Technology/viajunto-contexto).

## Rodando local

```bash
cp .env.example .env
yarn install
yarn dev                # http://localhost:5173
```

**O site não precisa de API para rodar.** O backend (`viajunto-api`) ainda não existe.
Sem `VITE_API_URL`, a lista de espera mostra "A lista de espera abre em breve" e não envia
nada.

## Scripts

| Script | O que faz |
|---|---|
| `yarn dev` | Servidor de desenvolvimento |
| `yarn build` | Checagem de tipos, build de produção em `dist/` e pré-render da landing |
| `yarn lint` | ESLint |
| `yarn test` | Testes unitários e de componentes (Vitest + Testing Library) |
| `yarn test:e2e` | Playwright no desktop e no celular. Não precisa da API |

## Variáveis de ambiente

| Variável | Uso |
|---|---|
| `VITE_API_URL` | URL da API. Vazio = sem backend, e a lista de espera mostra "abre em breve" |
| `VITE_SITE_URL` | URL pública do site, usada no sitemap, no robots.txt e no link canônico. O padrão é `https://www.viajunto.com.br`, que ainda precisa ser registrado |

## Páginas

| Rota | O quê |
|---|---|
| `/` | Landing: hero, a dor dos "cinco apps", recursos, como funciona, desafios e vídeo com IA, planos e lista de espera |

## API pendente

A integração com o backend fica em aberto. O que o web já espera está em `src/lib/tipos.ts`
e em `docs/repositorios.md` no repositório de contexto.

| Chamada | Contrato | Situação |
|---|---|---|
| `api.entrarNaListaDeEspera` | `POST /lista-de-espera` com `{ email, origem, site }` → `201 { inscrito: true }`. Os erros seguem o formato `{ erro, codigo }` | O cliente está pronto e testado com a API simulada. Falta o endpoint |

## Deploy (Vercel)

O deploy segue o mesmo esquema dos outros sites:

1. O build é `yarn build`, com saída em `dist/`.
2. Depois do `vite build`, o `scripts/prerender.mjs` grava o HTML já renderizado da
   landing em `dist/index.html`, com título, descrição e link canônico.
3. O mesmo script gera o `sitemap.xml` e o `robots.txt`.
4. O shell vazio da SPA fica em `dist/app.html`, e o `vercel.json` reescreve para ele toda
   rota que não é arquivo.

Quando a API existir, configure `VITE_API_URL` no projeto da Vercel e libere o domínio do
site no CORS da API.
