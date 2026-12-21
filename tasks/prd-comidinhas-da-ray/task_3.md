# Tarefa 3.0: Motor determinístico de nutrição, marmitas e lista de compras

## Visão geral

Implementa os serviços de domínio em TypeScript puro responsáveis por somar calorias e macronutrientes diários (ignorando refeições puladas ou marcadas como "comer fora"), escalar quantidades de ingredientes para preparo em lote/marmita e agregar ingredientes repetidos na lista de compras por corredor do mercado com cálculo dos dois custos (consumo da semana e total no caixa).

<skills>
### Conformidade com skills

Não existem skills locais em `.agents/skills/` no projeto neste momento.
</skills>

<rules>
### Conformidade com o AGENTS.md e as rules

Verificado o workspace: não existem `AGENTS.md` nem `.agents/rules/` no repositório neste momento.
</rules>

<requirements>
- RF9, RF10: Cálculo determinístico dos totais diários de calorias e macros e porcentagem em relação à meta.
- RF7: Escala automática de ingredientes para visualização "Todos os N dias" (marmitas).
- RF11, RF12, RF13: Agregação de ingredientes iguais por seção do mercado e cálculo de dois custos (*Comida desta semana* vs *Total no caixa*) comparados ao orçamento.
</requirements>

## Subtarefas

- [x] 3.1 Implementar `NutritionCalculator` (`sumDailyMacros`, `scaleIngredientsForBatch`, cálculo de percentual da meta).
- [x] 3.2 Implementar `ShoppingListAggregator` (`aggregateFromPlan`, agrupamento por corredor, `calculateCosts` com flag de orçamento).
- [x] 3.3 Escrever suíte de testes unitários cobrindo todos os cenários determinísticos (`TU-01` a `TU-04`).

## Detalhes de implementação

Consulte **Design de implementação — Principais interfaces (`NutritionCalculator`, `ShoppingListAggregator`)** e **Abordagem de testes** no [techspec.md](file:///Users/larissaalbuquerque/Documents/APP-COMIDA/tasks/prd-comidinhas-da-ray/techspec.md).

## Critérios de aceitação relacionados

- CA-04
- CA-05
- CA-06
- CA-07

## Testes da tarefa

### Testes de unidade (se aplicável)

- [x] TU-01 — Agregação de ingredientes repetidos na lista de compras
- [x] TU-02 — Cálculo de dois custos (consumo vs caixa) e alerta de orçamento
- [x] TU-03 — Soma diária de calorias e macros excluindo refeições puladas/fora
- [x] TU-04 — Escala de ingredientes para modo marmita (`Todos os N dias`)

## Arquivos relevantes

- `src/lib/domain/nutrition-calculator.ts`
- `src/lib/domain/shopping-list-aggregator.ts`
- `src/lib/domain/__tests__/nutrition-calculator.test.ts`
- `src/lib/domain/__tests__/shopping-list-aggregator.test.ts`
