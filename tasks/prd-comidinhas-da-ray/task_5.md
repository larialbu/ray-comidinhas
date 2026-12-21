# Tarefa 5.0: Interface de Chat semanal e resumo "Sua semana está pronta"

## Visão geral

Constrói a aba **Chat** (`/chat`) onde a Ray conversa com a IA em linguagem natural para gerar ou ajustar as comidas da semana, incluindo opções rápidas de marmita/repetição, estado de carregamento amigável e a tela/modal de celebração **"Sua semana está pronta"** exibindo a conferência dos 7 dias contra as metas.

<skills>
### Conformidade com skills

Não existem skills locais em `.agents/skills/` no projeto neste momento.
</skills>

<rules>
### Conformidade com o AGENTS.md e as rules

Verificado o workspace: não existem `AGENTS.md` nem `.agents/rules/` no repositório neste momento.
</rules>

<requirements>
- RF3, RF4, RF5: Interface conversacional integrada ao `/api/chat/generate-plan` com histórico persistido e resumo pós-geração dos 7 dias.
- UI/UX: Paleta verde floresta/creme/mostarda, *mobile-first*, loading amigável e mensagens de erro claras em PT-BR.
</requirements>

## Subtarefas

- [x] 5.1 Implementar a página `/chat` com histórico de mensagens do Supabase, campo de envio, chips de sugestões rápidas e toggle de modo marmita (`batch_cooking`).
- [x] 5.2 Integrar envio para `POST /api/chat/generate-plan` com indicador de carregamento amigável e tratamento de erros (`502` / `400`).
- [x] 5.3 Implementar o componente **"Sua semana está pronta"** (`WeekReadySummary`) com barra de faixa de proteína/kcal, checklist dos 7 dias e botão CTA **"Ver minha semana"** levando para `/plano`.

## Detalhes de implementação

Consulte **Arquitetura do sistema — Visão dos componentes (`ChatView`, `WeekReadyModal`)** no [techspec.md](file:///Users/larissaalbuquerque/Documents/APP-COMIDA/tasks/prd-comidinhas-da-ray/techspec.md).

## Critérios de aceitação relacionados

- CA-03

## Testes da tarefa

### Testes de unidade (se aplicável)

- Coberto na lógica de validação (`TU-05`, Tarefa 4.0); validação visual/fluxo coberta no `E2E-01` (Tarefa 7.0).

## Arquivos relevantes

- `src/app/chat/page.tsx`
- `src/components/chat/ChatView.tsx`
- `src/components/chat/WeekReadySummary.tsx`
