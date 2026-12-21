# Especificação técnica

## Resumo

O **Comidinhas da Ray** será construído como uma aplicação web **Next.js (App Router)** com **TypeScript** e **Tailwind CSS**, projetada com foco *mobile-first* (navegação inferior fixa com 4 abas: `Plano`, `Chat`, `Compras` e `Você`) e responsividade completa para desktop, utilizando a paleta visual inspirada no Mealbird (fundo creme `#F6F3EB`, verde floresta `#1A3A2A`, verde sálvia `#DDE9E1`/`#A7C4B5` e mostarda `#DDA142`).

A camada de dados e autenticação será provida pelo **Supabase** (Auth + PostgreSQL com Row Level Security e migrations versionadas em `supabase/migrations/`). As chamadas à API do **Gemini Pro** (`@google/genai`) ocorrerão exclusivamente no servidor por meio de Next.js Route Handlers (`/api/chat/generate-plan`, `/api/meals/swap`, `/api/meals/swap-ingredient`), garantindo que a chave `GEMINI_API_KEY` nunca seja exposta no cliente e que os planos gerados sejam validados por schema (Zod) antes de serem persistidos no Supabase.

## Arquitetura do sistema

### Visão dos componentes

- **App Shell & Navegação (`AppShell`, `BottomNav`)**: Layout responsivo com barra inferior fixa no mobile (`Plano`, `Chat`, `Compras`, `Você`) e navegação adaptada no desktop, além de proteção de rotas autenticadas via middleware do Supabase.
- **Módulo de Autenticação & Perfil (`LoginForm`, `ProfileView`, `ProfileService`)**: Integração com Supabase Auth (e-mail/senha) e gestão de preferências alimentares, metas nutricionais diárias, orçamento semanal, restrições e equipamentos na tabela `profiles`.
- **Módulo de Chat & Geração IA (`ChatView`, `GeminiPlannerService`, `/api/chat/generate-plan`)**: Interface conversacional que envia o histórico do chat + perfil da usuária para o Gemini Pro usando *Structured Outputs* (JSON Schema), gera o plano de 7 dias, consolida receitas/marmitas e persiste no banco, exibindo em seguida a tela de celebração **"Sua semana está pronta"**.
- **Módulo do Plano Semanal & Receitas (`PlanView`, `WeekReadyModal`, `RecipeDetailSheet`, `NutritionCalculator`)**: Exibe o resumo diário (streak, kcal, proteína), seletor de 7 dias, cards de refeições com ação `✓ Feito` e `♡ Favoritar`, além da ficha da receita com alternância `Este dia` vs `Todos os N dias`, substituição de prato (`/api/meals/swap`), substituição de ingrediente (`/api/meals/swap-ingredient`) e opção `Pular ou comer fora`.
- **Módulo de Lista de Compras (`ShoppingListView`, `ShoppingListAggregator`)**: Agrega automaticamente os ingredientes das refeições ativas (excluindo puladas/fora), agrupa por corredor do mercado, permite alternar unidades (`g` / medidas caseiras), marcar itens comprados, adicionar itens avulsos e exibe o comparativo de **Comida desta semana** vs **Total no caixa** contra o orçamento.

```
[Browser / Mobile UI]
   │
   ├── (Auth & CRUD direto via Supabase SSR + RLS) ──▶ [Supabase Auth & PostgreSQL]
   │
   └── (Geração / Troca via IA) ──▶ [Next.js API Routes (/api/...)]
                                          │
                                          ├──▶ [Gemini Pro API (Structured JSON)]
                                          └──▶ [Supabase PostgreSQL (Persistência)]
```

## Design de implementação

### Principais interfaces

```typescript
interface GeminiPlannerService {
  generateWeeklyPlan(input: GeneratePlanInput): Promise<WeeklyPlanPayload>;
  swapMeal(input: SwapMealInput): Promise<MealRecipePayload>;
  swapIngredient(input: SwapIngredientInput): Promise<RecipeIngredient[]>;
}

interface ShoppingListAggregator {
  aggregateFromPlan(meals: MealSlotWithRecipe[]): ShoppingItem[];
  calculateCosts(items: ShoppingItem[], weeklyBudget: number): BudgetSummary;
}

interface NutritionCalculator {
  sumDailyMacros(meals: MealSlotWithRecipe[]): DailyNutritionSummary;
  scaleIngredientsForBatch(ingredients: RecipeIngredient[], factor: number): RecipeIngredient[];
}
```

### Modelos de dados

Todos os contratos JSON entre API/UI normalizam campos opcionais ausentes para `null`.

#### `Profile` — perfil alimentar e metas da usuária

| Campo | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| `id` | `uuid` | sim | Referência a `auth.users(id)` |
| `display_name` | `string` | sim | Nome exibido na saudação (padrão `"Ray"`) |
| `goal` | `string` | sim | Objetivo (`"emagrecimento" \| "manutencao" \| "hipertrofia"`) |
| `daily_kcal_target` | `number` | sim | Meta diária de calorias |
| `daily_protein_target` | `number` | sim | Meta diária mínima de proteínas (g) |
| `weekly_budget_brl` | `number` | sim | Orçamento semanal em reais |
| `servings_default` | `number` | sim | Número padrão de porções |
| `restrictions` | `string[]` | sim | Alergias e restrições alimentares |
| `loved_ingredients` | `string[]` | sim | Ingredientes favoritos |
| `avoided_ingredients` | `string[]` | sim | Ingredientes evitados |
| `kitchen_equipment` | `string[]` | sim | Equipamentos disponíveis (ex.: `airfryer`) |
| `streak_days` | `number` | sim | Contagem de dias seguidos concluindo refeições |

```text
{
  "id": "a1b2c3d4-0000-0000-0000-000000000001",
  "display_name": "Ray",
  "goal": "manutencao",
  "daily_kcal_target": 1900,
  "daily_protein_target": 150,
  "weekly_budget_brl": 250.00,
  "servings_default": 1,
  "restrictions": ["sem lactose"],
  "loved_ingredients": ["frango", "banana", "aveia"],
  "avoided_ingredients": ["coentro"],
  "kitchen_equipment": ["airfryer", "fogao", "liquidificador"],
  "streak_days": 3
}
```

#### `WeeklyPlanPayload` — plano semanal retornado pela IA e persistido

| Campo | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| `id` | `uuid` | sim | Identificador do plano semanal |
| `week_start` | `string` | sim | Data ISO de início (`YYYY-MM-DD`) |
| `estimated_food_cost` | `number` | sim | Custo proporcional dos alimentos da semana |
| `estimated_checkout_cost` | `number` | sim | Custo estimado no caixa (embalagens inteiras) |
| `days` | `PlanDay[]` | sim | Lista ordenada dos 7 dias da semana |

```text
{
  "id": "p1000000-0000-0000-0000-000000000001",
  "week_start": "2026-12-21",
  "estimated_food_cost": 186.62,
  "estimated_checkout_cost": 273.46,
  "days": [
    {
      "day_index": 0,
      "date": "2026-12-21",
      "total_kcal": 1878,
      "total_protein_g": 160,
      "meals": []
    }
  ]
}
```

#### `MealRecipePayload` — refeição e receita detalhada

| Campo | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| `slot_id` | `uuid` | sim | ID da alocação no dia |
| `recipe_id` | `uuid` | sim | ID da receita (compartilhada se for marmita/repetição) |
| `category` | `string` | sim | `"cafe" \| "almoco" \| "jantar" \| "lanche"` |
| `title` | `string` | sim | Nome do prato |
| `prep_time_min` | `number` | sim | Tempo estimado em minutos |
| `repeat_count` | `number` | sim | Quantas vezes aparece na semana (`×3 esta semana`) |
| `status` | `string` | sim | `"planned" \| "done" \| "skipped_out"` |
| `is_favorite` | `boolean` | sim | Se a receita está favoritada |
| `kcal` | `number` | sim | Calorias da porção |
| `protein_g` | `number` | sim | Proteínas (g) |
| `carbs_g` | `number` | sim | Carboidratos (g) |
| `fat_g` | `number` | sim | Gorduras (g) |
| `ingredients` | `RecipeIngredient[]` | sim | Lista de ingredientes com gramas e macros individuais |
| `steps` | `string[]` | sim | Passo a passo do modo de preparo |

```text
{
  "slot_id": "s1000000-0000-0000-0000-000000000001",
  "recipe_id": "r1000000-0000-0000-0000-000000000001",
  "category": "cafe",
  "title": "Mingau de aveia proteico com banana e canela",
  "prep_time_min": 8,
  "repeat_count": 3,
  "status": "done",
  "is_favorite": false,
  "kcal": 510,
  "protein_g": 41,
  "carbs_g": 78,
  "fat_g": 5,
  "ingredients": [
    {
      "name": "Aveia em flocos (crua)",
      "grams": 60,
      "household_measure": "≈ 0,7 xícara em cru",
      "aisle": "Mercearia",
      "kcal": 233,
      "protein_g": 8,
      "estimated_food_cost": 1.20,
      "estimated_pack_cost": 6.50
    }
  ],
  "steps": ["Misture a aveia com água ou leite vegetal.", "Cozinhe em fogo baixo por 5 minutos."]
}
```

#### `ApiError` — envelope de erro padrão

| Código | HTTP | Significado |
| --- | --- | --- |
| `UNAUTHORIZED` | `401` | Sessão Supabase ausente ou expirada |
| `VALIDATION_ERROR` | `400` | Payload inválido na requisição |
| `GEMINI_UPSTREAM_ERROR` | `502` | Falha ou resposta malformada da API do Gemini Pro |

```text
{
  "error": {
    "code": "GEMINI_UPSTREAM_ERROR",
    "message": "Não foi possível gerar o cardápio agora. Tente novamente em instantes."
  }
}
```

#### Esquema do Banco de Dados (Supabase Migrations)

As migrations serão criadas em `supabase/migrations/` na seguinte estrutura relacional (com RLS `auth.uid() = user_id` em todas as tabelas):

- `profiles`: `id (uuid PK)`, `display_name`, `goal`, `daily_kcal_target`, `daily_protein_target`, `weekly_budget_brl`, `servings_default`, `restrictions (jsonb)`, `loved_ingredients (jsonb)`, `avoided_ingredients (jsonb)`, `kitchen_equipment (jsonb)`, `streak_days`, `updated_at`.
- `recipes`: `id (uuid PK)`, `user_id (uuid FK)`, `title`, `category`, `prep_time_min`, `kcal`, `protein_g`, `carbs_g`, `fat_g`, `ingredients (jsonb)`, `steps (jsonb)`, `is_favorite`, `created_at`.
- `weekly_plans`: `id (uuid PK)`, `user_id (uuid FK)`, `week_start (date)`, `estimated_food_cost`, `estimated_checkout_cost`, `created_at`.
- `meal_slots`: `id (uuid PK)`, `plan_id (uuid FK)`, `recipe_id (uuid FK)`, `user_id (uuid FK)`, `day_index (int 0..6)`, `slot_date (date)`, `category`, `status ('planned'|'done'|'skipped_out')`.
- `shopping_items`: `id (uuid PK)`, `plan_id (uuid FK)`, `user_id (uuid FK)`, `name`, `aisle`, `total_grams`, `household_measure`, `estimated_food_cost`, `estimated_pack_cost`, `is_checked`, `is_manual`.
- `chat_messages`: `id (uuid PK)`, `user_id (uuid FK)`, `plan_id (uuid FK nullable)`, `role ('user'|'assistant')`, `content`, `created_at`.

### Endpoints da API

#### Visão geral

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/api/chat/generate-plan` | Envia mensagem do chat + perfil para o Gemini Pro e gera/atualiza o plano de 7 dias |
| `POST` | `/api/meals/swap` | Gera uma receita substituta compatível para um slot específico |
| `POST` | `/api/meals/swap-ingredient` | Substitui um ingrediente da receita mantendo equilíbrio nutricional |

---

#### `POST /api/chat/generate-plan`

Recebe a mensagem da Ray no chat, consulta o perfil no Supabase, chama o Gemini Pro com schema JSON estrito, salva o plano semanal e a lista de compras agregada no Supabase e retorna o plano pronto.

**Corpo**

| Parâmetro | Tipo | Padrão | Regras |
| --- | --- | --- | --- |
| `message` | `string` | — | Obrigatório, 1 a 1000 caracteres |
| `week_start` | `string` | segunda-feira atual | Formato `YYYY-MM-DD` |
| `batch_cooking` | `boolean` | `true` | Indica se deve priorizar marmitas/repetições |

**Respostas**

| Status | Corpo | Quando |
| --- | --- | --- |
| `200` | `WeeklyPlanPayload` | Plano gerado e persistido com sucesso |
| `400` | `ApiError` | Mensagem vazia ou formato inválido |
| `401` | `ApiError` | Usuário não autenticado no Supabase |
| `502` | `ApiError` | Erro na API do Gemini Pro ou JSON fora do schema |

**Exemplo — sucesso**

```http
POST /api/chat/generate-plan
```

```text
{
  "message": "Quero uma semana prática com marmitas de frango no almoço e sem lactose",
  "week_start": "2026-12-21",
  "batch_cooking": true
}
```

> No frontend, após retorno `200`, o usuário é direcionado ao resumo **"Sua semana está pronta"** com os 7 dias validados.

**Exemplo — erro na origem**

```http
POST /api/chat/generate-plan
```

```text
{
  "error": {
    "code": "GEMINI_UPSTREAM_ERROR",
    "message": "Não foi possível gerar o cardápio agora. Tente novamente em instantes."
  }
}
```

---

#### `POST /api/meals/swap`

Substitui uma refeição específica (`slot_id`) por outra opção gerada pelo Gemini Pro respeitando o orçamento restante e as metas do dia.

**Corpo**

| Parâmetro | Tipo | Padrão | Regras |
| --- | --- | --- | --- |
| `slot_id` | `uuid` | — | Obrigatório, pertencente ao usuário autenticado |
| `reason` | `string` | `null` | Motivo opcional (ex.: `"algo mais rápido"`) |

**Respostas**

| Status | Corpo | Quando |
| --- | --- | --- |
| `200` | `MealRecipePayload` | Nova receita salva e lista de compras recalculada |
| `400` | `ApiError` | `slot_id` ausente ou inválido |
| `401` | `ApiError` | Não autenticado |
| `502` | `ApiError` | Falha na geração da alternativa pelo Gemini Pro |

---

#### `POST /api/meals/swap-ingredient`

Substitui um ingrediente específico dentro de uma receita e recalcula os macros e a lista de compras.

**Corpo**

| Parâmetro | Tipo | Padrão | Regras |
| --- | --- | --- | --- |
| `recipe_id` | `uuid` | — | Obrigatório |
| `ingredient_name` | `string` | — | Nome do ingrediente a substituir |
| `preference` | `string` | `null` | Sugestão opcional (ex.: `"trocar por patinho"`) |

**Respostas**

| Status | Corpo | Quando |
| --- | --- | --- |
| `200` | `MealRecipePayload` | Receita atualizada e lista recalculada |
| `400` | `ApiError` | Parâmetros inválidos |
| `401` | `ApiError` | Não autenticado |
| `502` | `ApiError` | Falha na API do Gemini Pro |

---

## Pontos de integração

- **Gemini Pro API (`@google/genai`)**: Executada exclusivamente nos Route Handlers server-side usando `GEMINI_API_KEY`. Utiliza `responseMimeType: "application/json"` com schema estruturado e timeout de 45s. Em caso de falha de parse ou rede, retorna `502` amigável sem sobrescrever o plano ativo anterior.
- **Supabase Auth & PostgreSQL (`@supabase/ssr`)**: Gerencia sessão via cookies HTTP-only no Next.js Middleware e persiste todos os dados com RLS habilitado por `user_id`.

## Abordagem de testes

### Testes de unidade

| ID | Nome do caso de teste | Critérios de aceitação | Resultado esperado |
| --- | --- | --- | --- |
| TU-01 | Agregação de ingredientes repetidos na lista de compras | CA-07 | Ingredientes iguais de receitas diferentes e marmitas são somados em gramas e agrupados por corredor |
| TU-02 | Cálculo de dois custos (consumo vs caixa) e alerta de orçamento | CA-07 | Retorna `estimated_food_cost`, `estimated_checkout_cost` e flag indicando se está dentro do orçamento |
| TU-03 | Soma diária de calorias e macros excluindo refeições puladas/fora | CA-05, CA-06 | Refeições `skipped_out` não entram na soma nutricional do dia nem na lista de compras |
| TU-04 | Escala de ingredientes para modo marmita (`Todos os N dias`) | CA-04 | Multiplica quantidades em gramas pelo `repeat_count` da receita na semana |
| TU-05 | Validação de schema Zod da resposta do Gemini Pro | CA-03 | Rejeita payloads incompletos e dispara erro tratado sem corromper o estado |

### Testes de integração

| ID | Nome do caso de teste | Critérios de aceitação | Resultado esperado |
| --- | --- | --- | --- |
| TI-01 | `POST /api/chat/generate-plan` com mock do Gemini Pro | CA-03 | Persiste plano de 7 dias, `meal_slots` e `shopping_items` no Supabase e retorna `200` |
| TI-02 | `POST /api/meals/swap` e recálculo de lista | CA-05 | Atualiza apenas o slot selecionado e recalcula os totais do dia e da lista |
| TI-03 | Proteção de rotas e RLS por usuário autenticado | CA-01, CA-02 | Requisições sem sessão retornam `401` e usuário não acessa dados de terceiros |

### Testes E2E

| ID | Nome do caso de teste | Critérios de aceitação | Resultado esperado |
| --- | --- | --- | --- |
| E2E-01 | Login, configuração de perfil e geração via Chat | CA-01, CA-02, CA-03 | Usuária faz login, salva orçamento/metas, envia prompt no Chat e vê a tela "Sua semana está pronta" |
| E2E-02 | Fluxo no Plano: marcar Feito, abrir receita e pular refeição | CA-04, CA-05, CA-06 | Marcar como Feito atualiza progresso; alternar "Todos os N dias" escala ingredientes; "Comer fora" reduz lista |
| E2E-03 | Fluxo na Lista de Compras mobile-first | CA-07 | Itens agrupados por seção são marcados como comprados e o comparativo de orçamento permanece visível |

## Sequenciamento do desenvolvimento

### Ordem de construção

1. **Setup do projeto e Design System**: Inicializar Next.js + TypeScript + Tailwind CSS com os tokens da paleta verde/creme/mostarda, fontes e `AppShell` com `BottomNav` (`Plano`, `Chat`, `Compras`, `Você`).
2. **Supabase & Migrations**: Criar o arquivo inicial em `supabase/migrations/` com todas as tabelas, índices e políticas RLS, além da tela de login simples e página `Você` (perfil).
3. **Motor determinístico (Compras & Nutrição)**: Implementar `ShoppingListAggregator` e `NutritionCalculator` com testes unitários (`TU-01` a `TU-04`).
4. **Integração Gemini Pro & Chat**: Implementar `/api/chat/generate-plan`, tela `Chat` e modal/tela **"Sua semana está pronta"**.
5. **Tela Plano, Detalhes da Receita & Trocas**: Implementar cards diários, ação `✓ Feito`, `♡ Favoritar`, modal de receita (`Este dia` / `Todos os N dias`), `/api/meals/swap`, `/api/meals/swap-ingredient` e `Pular ou comer fora`.
6. **Tela Compras & Verificação E2E**: Implementar lista agrupada por corredor, toggle `g`/medidas, resumo de custos e rodar suíte de testes.

### Dependências técnicas

- Conta gratuita no **Supabase Cloud** com URL e `ANON_KEY` configuradas em `.env.local`.
- Chave **`GEMINI_API_KEY`** com acesso ao modelo Gemini Pro configurada em `.env.local`.
- Node.js 20+ instalado localmente.

## Monitoramento e observabilidade

- Logs estruturados no servidor (console JSON em desenvolvimento) para chamadas aos endpoints `/api/chat/*` e `/api/meals/*`, registrando latência da API do Gemini Pro, tokens consumidos (quando disponível) e erros de validação (`VALIDATION_ERROR`, `GEMINI_UPSTREAM_ERROR`) sem logar dados sensíveis ou chaves.

## Considerações técnicas

### Principais decisões

- **Next.js App Router como BFF local**: Escolhido para rodar frontend e Route Handlers no mesmo processo local (`npm run dev`), protegendo a `GEMINI_API_KEY` no servidor sem exigir um backend separado.
- **Structured Outputs + Zod para o Gemini Pro**: Garante que o cardápio gerado venha tipado e pronto para cálculo determinístico de macros e agregação da lista de compras, evitando parsing frágil de texto livre.
- **Cálculo determinístico no código após geração**: Soma diária, escala de marmitas e agregação da lista de compras são calculadas em TypeScript puro a partir dos ingredientes persistidos, garantindo consistência imediata ao marcar "Comer fora" ou trocar pratos sem gastar chamadas extras de IA.

### Riscos conhecidos

- **Variação ou alucinação de preços/macros pela IA**: Mitigado com instruções claras no prompt para medidas em gramas e preços médios de supermercados brasileiros (BR), além de validação por faixas no schema Zod.
- **Latência na geração de 7 dias completos**: Mitigado exibindo estado de loading acolhedor no Chat e permitindo que trocas pontuais usem endpoints mais rápidos de refeição única.

### Conformidade com o AGENTS.md e as rules

Verificado o diretório raiz do workspace (`/Users/larissaalbuquerque/Documents/APP-COMIDA`): até o momento não existem arquivos `AGENTS.md` nem `.agents/rules/` no repositório. Caso sejam adicionados posteriormente, esta especificação deverá ser revisada para aderir às convenções definidas.

### Conformidade com skills

Verificado o workspace: não existem skills locais em `.agents/skills/` no projeto neste momento.

### Arquivos relevantes e dependentes

- [prd.md](file:///Users/larissaalbuquerque/Documents/APP-COMIDA/tasks/prd-comidinhas-da-ray/prd.md) — Documento de Requisitos do Produto que origina esta TechSpec.
- `supabase/migrations/` — Migrations SQL a serem criadas para o schema e RLS no Supabase.
- `.env.local` — Variáveis locais (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`).
