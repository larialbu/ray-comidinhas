# Tarefa 7.0: Tela Lista de Compras inteligente e testes E2E

## Visão geral

Implementa a aba **Compras** (`/compras`) agrupada por corredores do mercado, com resumo financeiro de dois custos (*Comida desta semana* vs *Total no caixa*) e badge comparativo do orçamento, alternância de unidades, marcação de itens comprados, adição de itens avulsos e compartilhamento, além da execução da suíte completa de testes E2E da aplicação.

<skills>
### Conformidade com skills

Não existem skills locais em `.agents/skills/` no projeto neste momento.
</skills>

<rules>
### Conformidade com o AGENTS.md e as rules

Verificado o workspace: não existem `AGENTS.md` nem `.agents/rules/` no repositório neste momento.
</rules>

<requirements>
- RF11, RF12, RF13: Lista consolidada por corredor do mercado, exibição de dois custos (*Comida desta semana* e *Total no caixa*), selo de orçamento, toggle de unidades (`g` / medidas), marcar comprado, item avulso e compartilhamento.
- Validação E2E dos fluxos críticos em viewport mobile e desktop.
</requirements>

## Subtarefas

- [x] 7.1 Implementar card de orçamento em `/compras` exibindo `Comida desta semana`, `Total no caixa`, explicação "Por que dois custos?" e selo de aderência ao orçamento.
- [x] 7.2 Implementar lista agrupada por seção do mercado (Hortifrúti, Carnes, Laticínios, Mercearia etc.) com checkbox circular, toggle `g` / medidas, adição de item avulso e botão de compartilhar/copiar lista.
- [x] 7.3 Implementar e executar os testes E2E com Playwright (`E2E-01`, `E2E-02`, `E2E-03`) em viewport mobile.

## Detalhes de implementação

Consulte **Arquitetura do sistema (`ShoppingListView`)** e **Abordagem de testes — Testes E2E** no [techspec.md](file:///Users/larissaalbuquerque/Documents/APP-COMIDA/tasks/prd-comidinhas-da-ray/techspec.md).

## Critérios de aceitação relacionados

- CA-01
- CA-02
- CA-03
- CA-04
- CA-05
- CA-06
- CA-07

## Testes da tarefa

### Testes E2E (se aplicável)

- [ ] E2E-01 — Login, configuração de perfil e geração via Chat
- [ ] E2E-02 — Fluxo no Plano: marcar Feito, abrir receita e pular refeição
- [ ] E2E-03 — Fluxo na Lista de Compras mobile-first

## Arquivos relevantes

- `src/app/compras/page.tsx`
- `src/components/shopping/ShoppingListView.tsx`
- `src/components/shopping/BudgetSummaryCard.tsx`
- `e2e/comidinhas-da-ray.spec.ts`
