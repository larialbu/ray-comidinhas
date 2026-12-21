# Tarefa 6.0: Tela Plano semanal, marcação de Feito e detalhes da receita

## Visão geral

Implementa a tela principal **Plano** (`/plano`) com saudação contextual, contador de streak, barras de progresso diário de kcal e proteínas, seletor dos 7 dias, cards de refeições com ações `✓ Feito` e `♡ Favoritar`, além da ficha completa da receita (`RecipeDetailSheet`) com alternância `Este dia` vs `Todos os N dias`, ficha nutricional linha a linha e ações de troca e `Pular ou comer fora`.

<skills>
### Conformidade com skills

Não existem skills locais em `.agents/skills/` no projeto neste momento.
</skills>

<rules>
### Conformidade com o AGENTS.md e as rules

Verificado o workspace: não existem `AGENTS.md` nem `.agents/rules/` no repositório neste momento.
</rules>

<requirements>
- RF6: Saudação, streak, barras diárias, seletor de 7 dias, marcar `✓ Feito` e favoritar (`♡`).
- RF7: Detalhe da receita com gramas/medidas caseiras, modo de preparo, "Como calculamos isso" e tabs `Este dia` / `Todos os N dias`.
- RF8: Ações "Trocar este prato", "Substituir um ingrediente" e "Pular ou comer fora" atualizando totais e lista de compras.
- RF9, RF10: Exibição em tempo real dos totais diários e progresso em relação às metas.
</requirements>

## Subtarefas

- [x] 6.1 Implementar cabeçalho da tela `/plano` (saudação, streak de dias seguidos, resumo de kcal/proteína do dia e seletor dos 7 dias com filtro "A semana toda").
- [x] 6.2 Implementar cards de refeição com badge `×N esta semana`, botão `✓ Feito` (atualizando status no Supabase e streak), botão `♡` e CTA `Ver receita →`.
- [x] 6.3 Implementar `RecipeDetailSheet` com pills de macros, tabs `Este dia` / `Todos os N dias` (usando `scaleIngredientsForBatch`), seção expansível "Como calculamos isso" e passo a passo.
- [x] 6.4 Conectar ações `Trocar este prato` (`/api/meals/swap`), `Substituir um ingrediente` (`/api/meals/swap-ingredient`) e `Pular ou comer fora` (atualizando `meal_slots` e recalculando `shopping_items`).

## Detalhes de implementação

Consulte **Arquitetura do sistema (`PlanView`, `RecipeDetailSheet`)** e **Modelos de dados (`MealRecipePayload`)** no [techspec.md](file:///Users/larissaalbuquerque/Documents/APP-COMIDA/tasks/prd-comidinhas-da-ray/techspec.md).

## Critérios de aceitação relacionados

- CA-04
- CA-05
- CA-06

## Testes da tarefa

### Testes de unidade (se aplicável)

- Lógica de soma e escala testada em `TU-03` e `TU-04` (Tarefa 3.0); fluxo completo testado em `E2E-02` (Tarefa 7.0).

## Arquivos relevantes

- `src/app/plano/page.tsx`
- `src/components/plan/PlanView.tsx`
- `src/components/plan/MealCard.tsx`
- `src/components/plan/RecipeDetailSheet.tsx`
