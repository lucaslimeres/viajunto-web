# Viajunto — Web

Site do Viajunto, o app para a viagem do grupo, num lugar só. Tem a **landing page** e o
**Viajunto no navegador**: tudo o que o app faz na mesma versão (hoje a 1.0: conta,
viagens e convites), na mesma API.

O produto, a marca e o protótipo ficam no repositório de contexto,
[viajunto-contexto](https://github.com/UBEN-Technology/viajunto-contexto).

## Rodando local

```bash
cp .env.example .env
yarn install
yarn dev                # http://localhost:5173
```

Para entrar e usar as viagens, aponte `VITE_API_URL` para a
[viajunto-api](https://github.com/UBEN-Technology/viajunto-api) (local ou a de produção).
A origem do site precisa estar no `CORS_ORIGIN` da API. Sem `VITE_API_URL`, a landing
funciona e as telas que precisam da API dizem que "abre em breve".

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
| `VITE_API_URL` | URL da API (ex.: `https://viajunto-api-production.up.railway.app`). Vazio = sem backend, e as telas mostram "abre em breve" |
| `VITE_SITE_URL` | URL pública do site, usada no sitemap, no robots.txt e no link canônico. O padrão é `https://www.viajunto.com.br`, que ainda precisa ser registrado |

## Páginas

| Rota | O quê |
|---|---|
| `/` | Landing: hero, a dor dos "cinco apps", recursos (com "Em breve" no que ainda não está no app), como funciona, desafios e vídeo com IA, planos e o formulário "Fale com a gente" |
| `/privacidade`, `/termos`, `/excluir-conta`, `/suporte` | Páginas pedidas pelas lojas (pré-renderizadas) |
| `/entrar`, `/nome` | Login com e-mail e código de 6 números, e o nome no primeiro acesso |
| `/viagens`, `/viagens/nova` | Minhas viagens e criar viagem |
| `/viagens/$id`, `/viagens/$id/editar`, `/viagens/$id/convidar` | Viagem com os membros, editar ou excluir, e o convite |
| `/convite` | "Tenho um convite": colar o link ou digitar o código |
| `/c/$codigo` | Link do convite. Abre o app no celular quando ele está instalado; sem o app, a pessoa entra por aqui |
| `/viagens/$id/info`, `/roteiro`, `/notificacoes` | Informações e roteiro (1.1) e notificações (1.2) |
| `/viagens/$id/contas`, `/despesa`, `/acerto`, `/grupos`, `/grupo` | Contas da viagem, nova despesa ou edição, acerto via Pix e grupos de consumo (1.3) |
| `/viagens/$id/carros`, `/carro`, `/transporte`, `/compras`, `/item` | Carros com vagas, oferecer ou editar carro, como você vai (passagem ou por conta) e a lista de compras (1.4) |
| `/viagens/$id/ler-nota`, `/nota` | Ler a nota fiscal colando o link do QR Code ou digitando a chave, e dividir os itens por grupo (Todos, grupo de consumo ou Só eu) antes de lançar nas contas (1.5) |
| `/viagens/$id/desafios`, `/desafios/$desafioId`, `/criar-desafio` | Desafios e votações (1.6): votar ali mesmo, criar (nas pessoas ou em opções escritas; o desafio é decidido pelo grupo), encerrar e revelar o resultado junto. A apuração vem da API, e a tela busca de novo a cada 5 s até revelar |
| `/viagens/$id/galeria`, `/foto?fotoId=` | Galeria (1.7): as fotos do grupo por dia ou favoritas, enviar várias de uma vez (o navegador reduz a foto e manda direto para o armazenamento), curtir, apagar e denunciar. Num desafio com foto, a prova sai da tela do desafio |
| `/perfil`, `/pix` | Nome, chave Pix, sair e excluir a conta |

## API

Toda chamada passa por `src/lib/api.ts`, com os contratos em `src/lib/tipos.ts` (iguais aos
do `viajunto-mobile`). A sessão fica no `localStorage` (`viajunto.token`) e vai como
`Authorization: Bearer`. O formulário de contato da landing chama `POST /contato`, sem login.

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
