# Tarefa 4.0: Integração Gemini Pro e APIs de geração e troca

## Visão geral

Implementa o serviço server-side `GeminiPlannerService` com `@google/genai` e validação estrita por schema Zod, além dos Route Handlers `/api/chat/generate-plan`, `/api/meals/swap` e `/api/meals/swap-ingredient` que consomem a API do Gemini Pro, persistem os resultados no Supabase e recalculam automaticamente a lista de compras.

<skills>
### Conformidade com skills

Não existem skills locais em `.agents/skills/` no projeto neste momento.
</skills>

<rules>
### Conformidade com o AGENTS.md e as rules

Verificado o workspace: não existem `AGENTS.md` nem `.agents/rules/` no repositório neste momento.
</rules>

<requirements>
- RF3, RF4, RF5: Geração de cardápio semanal de 7 dias via Gemini Pro considerando perfil, restrições, orçamento e marmitas.
- RF8: Substituição de prato individual e substituição de ingrediente específico via IA.
- Restrição de segurança: `GEMINI_API_KEY` usada exclusivamente no servidor, com timeout e envelope de erro padronizado (`ApiError`).
</requirements>

## Subtarefas

- [x] 4.1 Definir schemas Zod para `WeeklyPlanPayload`, `MealRecipePayload` e `RecipeIngredient`, garantindo validação estrita das respostas da IA.
- [x] 4.2 Implementar `GeminiPlannerService` com `@google/genai` (Structured Outputs JSON, timeout de 45s e prompts em PT-BR com preços e medidas brasileiras).
- [x] 4.3 Implementar Route Handler `POST /api/chat/generate-plan` integrando perfil, Gemini Pro, persistência no Supabase (`weekly_plans`, `recipes`, `meal_slots`, `shopping_items`, `chat_messages`) e logs estruturados.
- [x] 4.4 Implementar Route Handlers `POST /api/meals/swap` e `POST /api/meals/swap-ingredient` com recálculo automático da lista de compras.
- [x] 4.5 Escrever testes unitários de validação de schema (`TU-05`) e testes de integração dos endpoints (`TI-01`, `TI-02`).

## Detalhes de implementação

Consulte **Endpoints da API**, **Pontos de integração (`Gemini Pro API`)** e **Modelos de dados (`ApiError`)** no [techspec.md](file:///Users/larissaalbuquerque/Documents/APP-COMIDA/tasks/prd-comidinhas-da-ray/techspec.md).

## Critérios de aceitação relacionados

- CA-03
- CA-05

## Testes da tarefa

### Testes de unidade (se aplicável)

- [x] TU-05 — Validação de schema Zod da resposta do Gemini Pro

### Testes de integração (se aplicável)

- [x] TI-01 — `POST /api/chat/generate-plan` com mock do Gemini Pro
- [x] TI-02 — `POST /api/meals/swap` e recálculo de lista

## Arquivos relevantes

- `src/lib/ai/schemas.ts`
- `src/lib/ai/gemini-planner.ts`
- `src/app/api/chat/generate-plan/route.ts`
- `src/app/api/meals/swap/route.ts`
- `src/app/api/meals/swap-ingredient/route.ts`
