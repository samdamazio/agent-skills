<!--
  Modelo de AGENTS.md para projetos onde agentes de IA escrevem código sem revisão linha a linha.
  Troque tudo entre <…>, apague as seções que não se aplicam e mantenha só regras duráveis
  (o que muda toda semana — versões, scripts, dependências — fica nos próprios arquivos).
  O CLAUDE.md do projeto deve conter só a linha: @AGENTS.md
  Se `next dev` inserir o bloco "nextjs-agent-rules" no topo, deixe-o lá e commite junto.
-->

# <nome-do-projeto>

<Uma ou duas frases: o que o produto é, para quem, e o idioma do público.>

## Fonte da verdade

Este arquivo descreve só regras e convenções. Para versões, dependências, scripts e configuração, leia os próprios arquivos (`package.json`, `.nvmrc`, `next.config.ts`, `tsconfig.json`, `.github/workflows/`) em vez de supor.

## Comandos

- Use **pnpm**; nunca npm ou yarn. A versão do Node está em `.nvmrc`.
- `pnpm dev` sobe o app; `pnpm build` gera o build de produção.
- `pnpm check` roda lint, typecheck, formatação, knip (código e dependências sem uso) e testes unitários. Antes de dar uma tarefa como concluída, rode `pnpm check`, `pnpm build`, `pnpm size` e `pnpm test:e2e`.
- `pnpm lint:fix` e `pnpm format` corrigem o que for automático.
- Todo commit passa pelo hook de pre-commit (husky + lint-staged): `eslint --fix` e depois `prettier --write` só nos arquivos staged. Não use `--no-verify`; se o hook falhar, corrija o erro apontado.
- Prettier tem versão exata no `package.json` (patches mudam a formatação); atualize de propósito, rodando `pnpm format` no mesmo commit. Ele já respeita o `.gitignore`; `.prettierignore` é só para o que é versionado e não deve ser formatado.
- ESLint usa flat config (`eslint.config.mjs`) com `eslint-config-next` (core-web-vitals + TypeScript), `typescript-eslint` `strictTypeChecked` e `eslint-config-prettier` por último; zero warnings. Ajuste regras ali, nunca desligue com comentários sem justificar na linha.
- O `tsconfig.json` tem flags estritas além do `strict` (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` etc.). Não afrouxe; trate o `undefined` que elas apontam.
- Mensagens de commit são validadas pelo commitlint no hook `commit-msg`.

## Testes

- Unitários com Vitest + Testing Library, colocalizados: `arquivo.test.ts(x)` ao lado do código. Todo hook, utilitário e componente com lógica ganha teste.
- Teste comportamento visível (papéis, textos, cliques com `userEvent`), não detalhes de implementação.
- Server Components `async` não rodam no Vitest: cubra-os com E2E.
- E2E com Playwright em `e2e/`, contra o build de produção, em desktop e celular. Importe `test`/`expect` de `e2e/fixtures.ts`: o teste falha com erro no console e expõe `checkA11y()` (axe, WCAG 2.2 AA). Toda rota nova ganha um E2E que chama `checkA11y()`.
- A cobertura tem piso em `vitest.config.mts` e o JS do cliente tem orçamento em `.size-limit.json`. Nunca baixe esses números para passar; suba o piso quando a cobertura real subir. Aumentar o orçamento só com motivo explícito no commit.
- Não use `.only`, `.skip` ou `test.fixme` em código commitado.
- Dados de teste nascem num seed do E2E (globalSetup) escrito direto no banco de teste. Nunca crie endpoint só para teste.

## Convenções de código

- <Idioma do código e dos textos. Ex.: código e identificadores em inglês; interface, metadata e comentários em pt-BR.>
- Server Components por padrão. Use `"use client"` só no menor componente que precisa de interatividade ou de APIs do navegador.
- APIs do navegador (`window`, `matchMedia` etc.) não podem rodar no servidor nem quebrar a hidratação. Prefira `useSyncExternalStore` com snapshot de servidor.
- Imports internos pelo alias `@/` (aponta para `src/`).
- Rotas ficam em `src/app/`. Componentes ficam em `src/components/<área>/`; o que for reutilizado entre áreas sobe para um nível compartilhado.
- Rotas tipadas estão ligadas: links para rotas inexistentes quebram o typecheck.
- <Se houver regra de negócio pura: `src/domain/` não importa servidor, banco, React nem Next (o ESLint barra), e tudo ali tem teste.>
- <Se houver área logada: toda página, server action e route handler chama a checagem de sessão por conta própria. O layout não protege dados: no Next 16 ele não impede os segmentos de rodar nem re-roda na navegação do cliente.>
- <Se houver multi-tenant: dados de cliente só por um helper que injeta o tenant em toda consulta, com teste de isolamento para cada tabela nova; acesso negado vira 404.>

## Design

- Cores, fontes e utilitários visuais são tokens em `<arquivo de tokens>`. Nunca use hex soltos nos componentes; se faltar um token, crie-o lá com as versões clara e escura.
- Todo visual precisa funcionar nos modos claro e escuro, no celular, com foco de teclado visível e respeitando `prefers-reduced-motion`.
- Funcionalidades ainda não construídas apontam para uma página "em construção", em vez de links quebrados ou botões mortos.
- Textos: verbos diretos, frases curtas e sem jargão técnico. O botão diz o que acontece.

## Verificação no navegador

O projeto configura o MCP do Chrome DevTools (`.mcp.json`). Use-o para abrir o app em `pnpm dev`, inspecionar o console, a rede e o layout, e conferir mudanças visuais antes de concluir.

## Dependências

- `pnpm-workspace.yaml` define `minimumReleaseAge`: o pnpm recusa versões publicadas há poucos dias (defesa contra pacotes comprometidos). Se uma instalação falhar por isso, escolha uma versão mais antiga; não reduza nem contorne a política.
- Pacotes com script de instalação precisam ser liberados em `allowBuilds`, um a um, com motivo.
- Vulnerabilidade em dependência indireta: force a versão corrigida em `overrides` do `pnpm-workspace.yaml`, com o GHSA no comentário.
- Antes de adicionar uma dependência, veja se a plataforma ou um pacote existente já resolve.

## CI

- `.github/workflows/ci.yml` roda qualidade, testes unitários, build + orçamento + E2E e verificações de segurança (gitleaks, OSV-Scanner, Semgrep, actionlint e zizmor). O job `ci` agrega todos e é o status check exigido.
- Em workflows: `permissions` mínimas, `timeout-minutes` em todo job, `persist-credentials: false` no checkout e actions fixadas por SHA completo com a versão em comentário. O Dependabot atualiza os SHAs.
- PRs patch e minor do Dependabot entram sozinhos com a CI verde. Majors pedem decisão: leia o changelog, ajuste o código no próprio PR se preciso e só então faça o merge.
- Falso positivo do gitleaks em valor fictício de teste: adicione a impressão digital em `.gitleaksignore`, nunca desligue a regra.
- Se a CI falhar, corrija a causa. Nunca desligue, pule ou enfraqueça um guardrail para fazer a CI passar.

## Git

- Nunca faça push direto no `main`. Todo trabalho vai num branch (`feat/…`, `fix/…`, `chore/…`) e entra por PR com squash merge; o título do PR vira o commit no `main`.
- Fluxo: `pnpm check` e os demais comandos de verificação passando → push do branch → `gh pr create` → `gh pr merge --auto --squash`. O PR entra sozinho quando a CI fica verde; se ela falhar, corrija no mesmo branch.
- A proteção do `main` está versionada em `.github/rulesets/main.json` e é aplicada por `scripts/apply-ruleset.sh`. Não a altere para contornar uma falha.
- Mensagens de commit e títulos de PR no padrão Conventional Commits (`feat:`, `fix:`, `chore:` …), com a descrição em <idioma>.
- Não commite `.env*` nem segredos. Variáveis novas vão no `.env.example`, só com nome e descrição.
- Dados reais de pessoas e empresas nunca entram no repositório, nem em testes ou exemplos. Use dados fictícios.
