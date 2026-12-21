# Tarefa 2.0: Migrations do Supabase, RLS, autenticação simples e perfil (`Você`)

## Visão geral

Cria as migrations SQL do banco de dados no Supabase (com Row Level Security por usuário), configura o cliente SSR e middleware de proteção de rotas, implementa a tela de login simples e constrói a aba **Você** para gestão das preferências alimentares, metas nutricionais, orçamento semanal e equipamentos da Ray.

<skills>
### Conformidade com skills

Não existem skills locais em `.agents/skills/` no projeto neste momento.
</skills>

<rules>
### Conformidade com o AGENTS.md e as rules

Verificado o workspace: não existem `AGENTS.md` nem `.agents/rules/` no repositório neste momento.
</rules>

<requirements>
- RF1: Login e cadastro simples integrados ao Supabase Auth.
- RF2: Cadastro e edição do perfil alimentar (objetivo, calorias, proteínas, orçamento em R$, porções, restrições/alergias, ingredientes favoritos/evitados, equipamentos e refeições incluídas).
- Migrations versionadas em `supabase/migrations/` com RLS habilitado.
</requirements>

## Subtarefas

- [x] 2.1 Criar migration inicial em `supabase/migrations/` para `profiles`, `recipes`, `weekly_plans`, `meal_slots`, `shopping_items` e `chat_messages` com políticas RLS (`auth.uid() = user_id`).
- [x] 2.2 Configurar `@supabase/ssr` (client, server e `middleware.ts`) protegendo todas as rotas privadas e APIs.
- [x] 2.3 Implementar tela de login/cadastro simples (`/login`) com feedback amigável em português.
- [x] 2.4 Implementar a aba **Você** (`/voce`) com formulário completo de perfil alimentar, metas, orçamento e exibição de streak.

## Detalhes de implementação

Consulte **Modelos de dados (`Profile`, `Esquema do Banco de Dados`)** e **Pontos de integração (`Supabase Auth & PostgreSQL`)** no [techspec.md](file:///Users/larissaalbuquerque/Documents/APP-COMIDA/tasks/prd-comidinhas-da-ray/techspec.md).

## Critérios de aceitação relacionados

- CA-01
- CA-02

## Testes da tarefa

### Testes de integração (se aplicável)

- [x] TI-03 — Proteção de rotas e RLS por usuário autenticado

## Arquivos relevantes

- `supabase/migrations/0001_initial_schema.sql`
- `src/lib/supabase/client.ts`
- `src/lib/supabase/server.ts`
- `src/middleware.ts`
- `src/app/login/page.tsx`
- `src/app/voce/page.tsx`
