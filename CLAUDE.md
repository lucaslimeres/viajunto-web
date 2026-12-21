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
  - `index` (landing) e as institucionais (`privacidade`, `termos`, `excluir-conta`, `suporte`).
  - A área logada, igual ao app: `entrar`, `nome`, `viagens/` (com `viagens/$id/pessoa/$usuarioId`:
    denunciar, bloquear e tirar; da 1.1, `roteiro`, `programa` e `dia`; da 1.3, `contas`, `despesa`, `acerto`, `grupos` e `grupo`; da 1.4, `carros`, `carro`, `transporte`, `compras` e `item`; da 1.5, `ler-nota` e `nota`; da 1.6, `desafios`, `desafios/$desafioId` e `criar-desafio`; da 1.7, `galeria` e `foto`; e, da 1.9, `premiacao` (o álbum da galera) e `figurinha` (o card dos stories: compartilhar pelo navegador ou baixar o PNG); e, da 2.0, `plano` (o plano da viagem e a compra do Passe no Pix ou no cartão); e, da 2.1, `acomodacao` (com as informações de cada uma: check-in, check-out, Wi-Fi, regras, outros cartões e contatos, decisão 29), `acomodacao-editar`, `quarto` (decisão 45: os quartos opcionais da acomodação, menos no hostel; no hotel e na pousada cada um cria o seu, na casa só quem organiza), `acomodacao-fotos` e `acomodacao-foto` (decisão 40: as fotos do lugar com título opcional; quem organiza escolhe várias, vê cada uma com o título antes de enviar, troca o título e apaga), `locomocao` (com o atalho dos Carros) e `trecho`; e, ainda na 2.1, `fantasma` (quem organiza põe quem não tem conta, com nome e e-mail opcional, e depois junta a uma conta), `cofrinho` (quanto cada um deu, planos pagos; a despesa pode sair toda ou em parte dele, e no acerto ele entra como uma pessoa) e `planilha` (a lista de compras por Excel, planos pagos: o modelo e as colunas vêm da API)), `notificacoes/` (decisão 33: a lista geral, com a viagem de cada aviso e os avisos da conta, e `preferencias`, o que chega no celular na conta e por viagem; o sino fica no cabeçalho, `features/notificacoes/`, e o antigo `viagens/$id/notificacoes` redireciona para a lista filtrada), `convite`, `c/$codigo`, `perfil`, `parceiros` (2.1: quem já viajou junto entra sozinho, e dá para acrescentar à mão; na viagem nova, a pessoa marca quem entra), `pix` (1.3), da 2.0 `pagamento`, `compras` (Minhas compras e o pedido de cancelamento com reembolso em até 7 dias, decisão 32), `assinatura`, `cartao` e `cobranca`, `denunciar` e `bloqueados`, e o painel administrativo `admin/` (`index` dashboard, `financeiro`, `viagens/` com o detalhe e o Passe de cortesia, `cancelamentos` (decisão 32: aprova o reembolso, que estorna na Pagar.me, ou recusa com resposta; desde a decisão 43, toda compra paga do `financeiro` e da viagem tem "Cancelar" em `TabelaCompras`, com o motivo: estorna na Pagar.me ou no Google Play, e a da App Store só tira o Passe; e, desde a decisão 44, o `financeiro` lista as Assinaturas do mês em `TabelaAssinaturas`, com "Parar a renovação" e "Cancelar" (agora, com o estorno da última cobrança), menos a da App Store), `integracoes` (decisão 28: liga, desliga e ordena as opções gratuita e paga da busca de lugares e da leitura da nota) e `administradores`), só para quem tem `admin` em `GET /eu` e só no site (o app não tem).
  - `routeTree.gen.ts` é gerado pelo plugin do router. Não editar.
- `src/features/landing/`: seções da landing na identidade 2.2 (topo noite com a andorinha, o rastro e o
  celular, a fileira de recursos, como funciona, os cartões de funções, os cartões de planos com a
  chamada coral, dúvidas e contato). Os botões das lojas ficam em `lojas.tsx`, com os links de `LOJAS` (`lib/conteudo.ts`).
- `src/components/rastro.tsx`: o rastro pontilhado da identidade 2.2 (topo da landing e cartão da viagem).
- `src/features/admin/`: as peças do painel administrativo (números, barras por dia e a tabela de compras).
- `src/features/contato.tsx`: formulário "Fale com a gente" (`POST /contato` da API, que manda o e-mail).
- `src/features/conta/area-logada.tsx`: guarda das telas que precisam de conta (sem sessão →
  `/entrar`, sem nome → `/nome`).
- `src/features/viagens/`: formulário da viagem, o link "voltar", as abas Viagem, Contas, Desafios e Galeria (`abas.tsx`, a barra de baixo do app), as peças das contas (`contas.tsx`), das votações (`desafios.tsx`), das fotos (`fotos.tsx`) e a figurinha do álbum (`figurinhas.tsx`), as peças dos planos (`planos.tsx`: o erro com "Ver planos", a escolha do cartão, a barra de uso e a vitrine dos quatro planos de "Planos e pagamento"), as informações opcionais de cada acomodação (`hospedagem.tsx`, decisão 29: o que a galera vê e os campos do formulário), o campo inteligente de lugares (`lugares.tsx`, 2.1: país, estado e cidade dos destinos, e o endereço da acomodação, com as sugestões pela API: OpenStreetMap ou Google, na ordem do painel), o envio das fotos pelo navegador (`envio-fotos.ts`: lê a hora do EXIF, reduz num canvas, sem a localização, e manda direto para o armazenamento pelo link assinado; também a foto de perfil, quadrada, 512 px), e o download das fotos (`baixar-fotos.ts`, decisão 36: uma pelo link assinado, todas num .zip montado por `lib/zip.ts`, ou uma por uma se o bucket não liberar o `GET`). A tela da viagem mostra o total gasto e o que tem no cofrinho (de `GET /contas`). O relatório da viagem (PDF ou Excel) fica na tela Contas e vem por `baixarArquivo()` de `lib/api.ts`. Desde a decisão 41, a tela Contas mostra os "Acertos feitos" (`acertos` de `GET /contas`), com "Desfazer" onde a API diz `podeReverter`, e o item da lista de compras tem "Observações" (opcional, até 200 letras), que aparece na lista.
- `src/features/viagens/visualizador.tsx` (decisão 45): a foto grande num pop-up, com "Foto anterior", "Próxima foto" e as setas do teclado, na galeria e na acomodação. `src/features/conta/recorte-foto.tsx` + `lib/recorte.ts`: antes de enviar a foto de perfil, a pessoa arrasta e dá zoom para escolher o quadrado (só no site; no app, o seletor do celular recorta).
- `src/components/ui/`: botão, input e `app.tsx` (avatar, selo, campo, aviso, confirmação). `logo.tsx` e `layout.tsx` têm o cabeçalho e o
  rodapé.
- `src/lib/`:
  - `api.ts`: cliente HTTP;
  - `tipos.ts`: contratos com a API;
  - `config.ts`: variáveis de ambiente;
  - `planos.ts` e `conteudo.ts`: textos e preços da landing. O fim do `planos.ts` (regras de tela dos planos, 2.0) é igual ao do mobile;
  - `sessao.tsx` + `sessao-contexto.ts`: token no `localStorage`, usuário logado e para onde
    ir depois do login;
  - `consultas.ts`, `convite.ts`, `datas.ts`, `desafios.ts`, `dinheiro.ts`, `esquemas.ts`, `figurinhas.ts`, `fotos.ts`, `links.ts`, `nota.ts`, `compras.ts` (Minhas compras: data e cor do selo), `configuracao.ts` (2.1: tipos de acomodação, meios de locomoção, pendências e validações), `parceiros.ts` (2.1: os textos e a busca dos parceiros), `planilha.ts` (2.1, só do site: confere o .xlsx, manda em base64 e baixa o modelo), e da 2.0 `cartao.ts` e `pagarme.ts` (a tokenização do cartão direto na Pagar.me): iguais aos do `viajunto-mobile`.
- `public/`: arquivos da marca copiados do repo de contexto (identidade 2.2, a andorinha):
  - `marca/*.svg` de `marca/logo/svg/`;
  - `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` e `icon-*.png` de `marca/icones/`;
  - `og-image-1200x630.png` de `marca/social/`;
  - `marca/email/horizontal-cor-640.png` de `marca/logo/png/sem-fundo/`: o logo do e-mail do
    código de login, que a API carrega daqui (`SITE_URL/marca/email/`). Não renomeie.
  Não edite aqui: gere de novo no contexto e copie.

## Regras específicas do web

- **Web e app fazem o mesmo.** Cada versão do `docs/planejamento.md` entra no app e no site.
  - Mesmas regras, textos e validações do app. `consultas.ts`, `convite.ts`, `datas.ts`,
    `desafios.ts`, `dinheiro.ts`, `esquemas.ts`, `figurinhas.ts`, `fotos.ts`, `links.ts`, `nota.ts`, `compras.ts`, `configuracao.ts` e `parceiros.ts` são cópias dos do mobile: mudou lá, mude aqui.
  - Exceção da 1.5: o site não tem câmera nem a leitura gratuita pela página da Sefaz (o
    navegador não deixa ler outra página). Lá a pessoa cola o link do QR Code ou digita a
    chave, e a API vai direto pela consulta paga.
  - Exceção da 1.8: despesa sem internet é só do app (o site precisa da conexão para abrir).
    O site lança como antes, sem `id` nem `lancadaEm`.
  - Na 1.7, o site escolhe as fotos pelo seletor de arquivos do navegador (no celular, ele
    já oferece a câmera). O bucket precisa liberar o `PUT` do domínio do site no CORS (veja
    o README da API).
  - Na 1.9, o card da figurinha precisa do token, então vem por `baixar()` de `lib/api.ts` (não
    dá para pôr o link da API direto num `<img>`). O site compartilha com `navigator.share`
    quando o navegador aceita arquivo (no celular) e, se não, oferece baixar o PNG.
  - Na 2.0, o site sempre vende (o `compraNoApp` da API só vale para o app), e só no Pix ou no
    cartão: a compra pela App Store e pelo Google Play é do app. Assinatura feita pela loja
    (`origem` apple ou google) se cancela na loja, então o site esconde a troca do cartão e o
    cancelar. Viagem que já tem um Passe só oferece o que falta (`podeComprarPasse`), e quem
    organiza vê "Ou assine" no plano da viagem (`podeAssinar`). Número e CVV do
    cartão vão do navegador direto para a Pagar.me (`tokenizarCartao`); a API recebe só o token.
  - Toda chamada passa por `lib/api.ts`, e todo contrato fica em `lib/tipos.ts`.
  - Nada de dado de servidor inventado no front.
  - Sem `VITE_API_URL`, `request` lança `ApiError` com o código `api_indisponivel`, e a
    tela diz que a função "abre em breve".
- **A API é a fonte da verdade**: o web não calcula saldo, divisão nem
  resultado de votação, só mostra o que a API devolve.
- **"Em breve" na landing:** recurso que ainda não está no app leva `emBreve` em
  `lib/conteudo.ts` (`RECURSOS` e `FUNCOES`), com a versão do
  `docs/planejamento.md` que o traz. **Ao terminar uma versão, tire o selo** do que ela entregou
  (ou troque o texto, se faltar só uma parte) e ajuste o e2e de `landing.spec.ts`.
- **Planos e preços** ficam em `lib/planos.ts`, iguais à discovery. Se mudarem, atualize
  os dois lugares.
- **Marca:**
  - Use só as cores e fontes dos tokens (`styles.css`).
  - Coral na ação principal, azul piscina no dinheiro, amarelo em desafios e votações.
  - Identidade 2.2 (manual em `marketing/identidade-nova/` do contexto): areia e noite na base, o escuro
    é o noite (`bg-noite`; o `variant="grafite"` do botão já pinta de noite), cartões grandes e
    arredondados, quem levou a votação em amarelo e só funções que o app já tem na landing.
  - Sobre o coral e o amarelo, o texto é sempre escuro, nunca branco.
  - Botões são pílulas, com alvo de toque mínimo de 44 px.
  - Ícones do `lucide-react`, nunca emoji.
- **Páginas pré-renderizadas** (`src/prerender.tsx` + `scripts/prerender.mjs`, que rodam
  no `yarn build`): toda página nova de conteúdo público entra em `PAGINAS`. As telas
  logadas e o convite não entram (dependem da sessão e da API).
- **Texto:** pt-BR, no tom da marca ("Bora?", "Contas zeradas! Amizade preservada.").

## Validar antes de subir

Rode `yarn lint`, `yarn build`, `yarn test` e `yarn test:e2e`, nos dois modos. Os e2e
não precisam da API:

- sem `VITE_API_URL`, testam o aviso de "abre em breve";
- com `VITE_API_URL` (qualquer URL, ex.: `VITE_API_URL=http://api.teste yarn test:e2e`),
  simulam a API: login, nome, criar viagem, convite e perfil (`e2e/conta.spec.ts`).

## Fluxo de branches

As branches são `feat/<assunto>` ou `fix/<assunto>`, criadas a partir da `main`. Quando
o trabalho termina, entra direto na `staging` (merge `--no-ff` e push) e na hora abre um PR
de `staging` para `main` (ou atualiza o que já estiver aberto). O Lucas só aprova e faz o
merge na `main`. Toda resposta a uma solicitação traz o link dos PRs abertos ou atualizados.
