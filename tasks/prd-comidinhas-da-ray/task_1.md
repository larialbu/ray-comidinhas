# Tarefa 1.0: Setup do projeto Next.js, Design System e AppShell mobile-first

## Visão geral

Inicializa o projeto Next.js (App Router) com TypeScript e Tailwind CSS, configurando os tokens visuais inspirados no Mealbird (paleta verde floresta, verde sálvia, creme e mostarda), o layout responsivo *mobile-first* com barra de navegação inferior (`Plano`, `Chat`, `Compras`, `Você`) e a infraestrutura base de testes unitários e E2E.

<skills>
### Conformidade com skills

Não existem skills locais em `.agents/skills/` no projeto neste momento.
</skills>

<rules>
### Conformidade com o AGENTS.md e as rules

Verificado o workspace: não existem `AGENTS.md` nem `.agents/rules/` no repositório neste momento.
</rules>

<requirements>
- Aplicação web local responsiva (*mobile-first* e desktop).
- Paleta visual adaptada: fundo creme (`#F6F3EB`), verde floresta (`#1A3A2A`), verde sálvia (`#A7C4B5` / `#DDE9E1`), amarelo mostarda (`#DDA142`) e cards brancos arredondados.
- Navegação inferior fixa com 4 abas: `Plano`, `Chat`, `Compras` e `Você`.
</requirements>

## Subtarefas

- [x] 1.1 Inicializar projeto Next.js (App Router) com TypeScript, ESLint e Tailwind CSS na raiz do workspace.
- [x] 1.2 Configurar tokens de cores, tipografia e estilos globais no Tailwind CSS (`#F6F3EB`, `#1A3A2A`, `#DDE9E1`, `#A7C4B5`, `#DDA142`).
- [x] 1.3 Criar `AppShell` e `BottomNav` responsivos com rotas base (`/plano`, `/chat`, `/compras`, `/voce`) e áreas de toque mínimas de 44x44px.
- [x] 1.4 Configurar Vitest (testes de unidade/integração), Playwright (E2E) e arquivo `.env.example`.

## Detalhes de implementação

Consulte as seções **Resumo**, **Arquitetura do sistema — Visão dos componentes (`AppShell`, `BottomNav`)** e **Sequenciamento do desenvolvimento** do [techspec.md](file:///Users/larissaalbuquerque/Documents/APP-COMIDA/tasks/prd-comidinhas-da-ray/techspec.md).

## Critérios de aceitação relacionados

- CA-01 (estrutura base de navegação autenticada)

## Testes da tarefa

### Testes de unidade (se aplicável)

- Não aplicável diretamente nesta tarefa (infraestrutura de testes configurada para as tarefas seguintes).

## Arquivos relevantes

- `package.json`
- `tailwind.config.ts`
- `src/app/layout.tsx`
- `src/components/layout/AppShell.tsx`
- `src/components/layout/BottomNav.tsx`
- `.env.example`
