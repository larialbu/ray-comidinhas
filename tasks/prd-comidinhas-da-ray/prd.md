# Documento de Requisitos do Produto (PRD)

## Visão geral

O **Comidinhas da Ray** é uma aplicação web local de planejamento de refeições semanais, controle nutricional e gestão de compras de supermercado, inspirada no Mealbird e criada sob medida para a Ray. O produto resolve a dificuldade de organizar o cardápio da semana equilibrando metas de calorias e macronutrientes, preferências alimentares, tempo na cozinha e orçamento disponível no supermercado, sem a necessidade de pagar assinaturas de aplicativos externos.

Utilizando um **chat conversacional** integrado à inteligência artificial (API do Gemini Pro) combinado com um perfil personalizado de preferências, o sistema gera e ajusta cardápios semanais completos de 7 dias com receitas reais, calcula automaticamente as informações nutricionais por ingrediente e por dia, organiza a lista de compras por seção do mercado com estimativa de custo (consumo da semana e total no caixa por embalagens) e oferece flexibilidade para marmitas, repetições, substituição de ingredientes e marcação de refeições feitas.

## Objetivos

- **Adoção e uso semanal recorrente:** Permitir que a Ray gere e acompanhe um cardápio semanal completo (7 dias) em menos de 3 minutos desde a configuração inicial ou atualização de metas.
- **Aderência ao orçamento:** Garantir que o custo estimado da lista de compras gerada respeite o limite semanal definido pelo usuário, exibindo alertas claros caso uma troca de refeição ultrapasse o orçamento.
- **Precisão e transparência nutricional:** Exibir o detalhamento diário de calorias e macronutrientes (proteínas, carboidratos e gorduras) por refeição e por ingrediente, permitindo visualizar o progresso em relação às metas diárias.
- **Redução de desperdício e esforço na cozinha:** Suportar planejamento de marmitas e repetições de receitas, consolidando ingredientes na lista de compras para evitar compras duplicadas ou itens sobrando.
- **Autonomia e persistência segura:** Manter os dados de perfil, planos, receitas e listas salvos de forma persistente por meio de autenticação simples e banco de dados no Supabase, rodando localmente sem custos de assinatura de terceiros.

## Histórias de usuário

- **US1:** Como Ray, quero fazer login de forma simples na aplicação para que meu perfil, meus cardápios semanais e minhas listas de compras fiquem salvos e acessíveis sempre que eu abrir o app.
- **US2:** Como Ray, quero configurar meu perfil alimentar (metas de calorias/proteínas, orçamento semanal, restrições, alergias, ingredientes que amo ou evito, equipamentos de cozinha disponíveis e número de porções) para que os cardápios gerados façam sentido para a minha realidade.
- **US3:** Como Ray, quero gerar automaticamente um cardápio semanal de 7 dias (café da manhã, almoço, jantar e lanches) adequado ao meu orçamento e às minhas metas nutricionais para não precisar pensar todos os dias no que cozinhar.
- **US4:** Como Ray, quero configurar quais refeições serão preparadas em formato de marmita ou repetidas ao longo de vários dias para cozinhar menos vezes na semana e economizar tempo.
- **US5:** Como Ray, quero trocar uma refeição específica do plano ou marcar que vou "comer fora" em um dia para adaptar o cardápio a imprevistos sem perder o controle das calorias e da lista de compras.
- **US6:** Como Ray, quero visualizar a ficha completa de cada receita com ingredientes em gramas/medidas, modo de preparo, tempo estimado e detalhamento nutricional por ingrediente para cozinhar com segurança e clareza.
- **US7:** Como Ray, quero acessar uma lista de compras automática organizada por seção do supermercado (hortifrúti, açougue, laticínios, mercearia etc.), com preços estimados e marcação de itens já colocados no carrinho, para fazer compras de forma rápida e dentro do orçamento.

## Principais funcionalidades

### 1. Autenticação Simples e Perfil Personalizado
Permite acesso privado à aplicação e armazenamento das preferências que guiam toda a geração de cardápios.
- **RF1:** O sistema deve oferecer login e cadastro simples integrados ao provedor de autenticação configurado (Supabase Auth).
- **RF2:** O sistema deve permitir cadastrar e editar o perfil alimentar contendo: objetivo (ex.: manutenção, emagrecimento, ganho de massa), meta diária de calorias e macronutrientes, orçamento semanal em reais (R$), número de pessoas/porções por receita, restrições/alergias, lista de ingredientes favoritos e evitados, equipamentos de cozinha disponíveis (ex.: airfryer, forno, liquidificador) e refeições que deseja incluir no plano (café da manhã, almoço, jantar, lanches).

### 2. Chat Conversacional e Geração Inteligente de Cardápio Semanal (Gemini Pro)
Cria e refina um plano alimentar de 7 dias por meio de um chat interativo com a IA, alinhado ao perfil, às metas nutricionais e ao orçamento.
- **RF3:** O sistema deve disponibilizar uma interface de **Chat** onde a usuária conversa em linguagem natural para solicitar a geração ou ajustes do cardápio de 7 dias utilizando a API do Gemini Pro, considerando automaticamente as preferências e metas do perfil.
- **RF4:** O usuário deve poder configurar no perfil ou pedir no chat dias/refeições em modo "marmita / repetição" (cozinhar uma vez para consumir em N dias) e o número de porções.
- **RF5:** Após a geração, o sistema deve exibir uma tela de resumo ("Sua semana está pronta") confirmando a aderência dos 7 dias às metas de proteína/calorias e apresentando cada refeição com nome, categoria, tempo estimado de preparo, indicador de repetição (`×N esta semana`), porções, resumo de calorias/macros e custo estimado.

### 3. Gestão Flexível do Cardápio, Acompanhamento Diário e Detalhes da Receita
Permite visualizar o plano dia a dia, marcar refeições concluídas, inspecionar receitas e fazer ajustes pontuais sem refazer toda a semana.
- **RF6:** Na tela principal (**Plano**), o usuário deve visualizar a saudação contextual ("Próximo: almoço"), contagem de dias seguidos (streak), barras de progresso de calorias/proteínas do dia, seletor dos 7 dias e cards de refeições com ação para marcar como **Feito** e favoritar (`♡`) receitas.
- **RF7:** O sistema deve permitir abrir qualquer refeição para visualizar ingredientes com quantidades exatas (em gramas e medidas caseiras), passo a passo de preparo, custo estimado, ficha nutricional linha a linha ("Como calculamos isso") e alternância entre a visão **"Este dia"** e **"Todos os N dias"** (escalando ingredientes para preparo em lote/marmita).
- **RF8:** O usuário deve poder solicitar a substituição de uma refeição individual ("Trocar este prato"), substituir um ingrediente específico dentro da receita ou marcar uma refeição/dia como "Pular ou comer fora", atualizando automaticamente os totais nutricionais, custos e a lista de compras.

### 4. Controle Nutricional Diário
Acompanha se o plano e os ajustes realizados atendem às metas diárias definidas.
- **RF9:** O sistema deve calcular e exibir os totais diários de calorias, proteínas, carboidratos e gorduras com base nos ingredientes das refeições planejadas para cada dia.
- **RF10:** O sistema deve apresentar indicadores visuais (barras de progresso ou gráficos simples) comparando o total planejado no dia com a meta configurada no perfil.

### 5. Lista de Compras Inteligente e Controle de Orçamento
Consolida todos os insumos necessários para a semana, organizados para facilitar a ida ao supermercado.
- **RF11:** O sistema deve gerar automaticamente uma lista de compras unificada a partir de todas as refeições ativas do cardápio semanal, somando quantidades de ingredientes repetidos.
- **RF12:** Os itens da lista devem ser agrupados por seção/corredor do supermercado (ex.: Hortifrúti, Carnes/Proteínas, Laticínios, Mercearia, Temperos), exibir quantidade total (com alternância de unidade, ex.: `g` / medidas caseiras) e apresentar dois indicadores de custo: **Comida desta semana** (valor proporcional consumido nas receitas) e **Total no caixa** (estimativa considerando embalagens fechadas no mercado).
- **RF13:** O usuário deve poder marcar/desmarcar itens como comprados, adicionar itens avulsos manualmente, compartilhar/exportar a lista e visualizar o selo comparativo com o orçamento semanal definido.

## Critérios de aceitação

- **CA-01 (RF1):** Dado que a usuária acesse a aplicação sem sessão ativa, quando informar credenciais válidas na tela de login, então deve ser autenticada e redirecionada para seu painel principal com seus dados carregados.
- **CA-02 (RF2):** Dado que a usuária acesse a área de perfil, quando salvar restrições alimentares, equipamentos e meta de orçamento semanal, então esses valores devem persistir entre sessões e ser aplicados na próxima geração de cardápio.
- **CA-03 (RF3, RF4, RF5):** Dado um perfil preenchido e a chave da API do Gemini Pro configurada, quando a usuária solicitar a geração do cardápio semanal (incluindo opção de marmitas/repetições), então o sistema deve exibir um plano de 7 dias com refeições detalhadas, porções, tempo de preparo e estimativa de custo.
- **CA-04 (RF6):** Dado um cardápio gerado, quando a usuária selecionar uma refeição, então deve visualizar todos os ingredientes com gramas, modo de preparo e a contribuição nutricional por ingrediente.
- **CA-05 (RF7, RF8):** Dado um cardápio ativo, quando a usuária trocar uma refeição ou marcar uma refeição como "Comer fora", então os totais nutricionais do dia, o custo estimado e a lista de compras semanal devem ser atualizados automaticamente.
- **CA-06 (RF9, RF10):** Dado qualquer dia do cardápio semanal, quando a usuária visualizar o resumo do dia, então os valores somados de calorias e macronutrientes devem corresponder à soma das refeições ativas daquele dia e exibir a porcentagem em relação à meta diária.
- **CA-07 (RF11, RF12, RF13):** Dado um cardápio semanal ativo, quando a usuária abrir a lista de compras, então os ingredientes iguais devem estar consolidados em um único item, categorizados por seção do mercado, com possibilidade de marcar como comprado e visualização clara se o total estimado está dentro ou acima do orçamento semanal.

## Experiência do usuário

- **Perfil de uso:** Aplicação pensada para a Ray, com foco em praticidade no dia a dia — seja planejando a semana no computador, cozinhando com o celular apoiado na bancada ou conferindo a lista de compras no corredor do supermercado.
- **Fluxo principal:**
  1. Login simples →
  2. Onboarding/edição rápida do perfil na aba **Você** (metas, orçamento, restrições e marmitas) →
  3. Conversa na aba **Chat** com a IA para gerar/ajustar o cardápio semanal e visualização do resumo **"Sua semana está pronta"** →
  4. Acompanhamento diário na aba **Plano** (marcar refeições como *Feito*, abrir receitas no modo cozinha e alternar *Este dia* / *Todos os N dias*) e conferência na aba **Compras** no mercado.
- **Diretrizes de UI/UX:**
  - **Identidade visual (paleta Mealbird adaptada):** Fundo creme suave (`#F6F3EB`), verde floresta escuro (`#1A3A2A`) para textos principais, cards de destaque e CTAs primários, verde sálvia (`#A7C4B5` / `#DDE9E1`) para badges e progresso, amarelo mostarda (`#DDA142`) para destaques e ações secundárias, e cards brancos arredondados.
  - **Navegação mobile-first:** Barra de navegação inferior fixa no mobile (e adaptada para barra lateral/topo no desktop) com 4 abas principais: **Plano**, **Chat**, **Compras** e **Você**.
  - Design responsivo garantindo excelente usabilidade tanto no celular (com uma mão) quanto no navegador do desktop.
  - Feedback claro durante carregamentos da IA (estados de loading amigáveis enquanto o Gemini Pro monta o plano) e mensagens de erro compreensíveis em português.
  - **Acessibilidade:** Contraste adequado entre texto e fundo, suporte completo a navegação por teclado, rótulos descritivos em formulários e botões com área de toque confortável (mínimo 44x44px) para uso com uma mão no mercado.

## Restrições técnicas de alto nível

- **Execução local:** A aplicação deve rodar localmente na máquina do usuário sem necessidade de infraestrutura paga de hospedagem para uso pessoal.
- **Integração com IA:** A geração de cardápios, receitas e substituições deve consumir a API do **Gemini Pro** fornecida pelo usuário via configuração/variável de ambiente segura (nunca exposta no código-fonte versionado).
- **Persistência e Autenticação (Supabase):** Deve utilizar o **Supabase** para autenticação simples e banco de dados relacional, com todas as alterações de estrutura versionadas por meio de **migrations** reproduzíveis.
- **Privacidade e segurança:** Chaves de API, tokens e credenciais do Supabase devem ser mantidos em variáveis de ambiente locais; os dados pessoais e alimentares da usuária devem ser protegidos por controle de acesso por usuário autenticado.
- **Desempenho:** A navegação entre dias do cardápio, marcação de itens na lista de compras e visualização de receitas já geradas deve ser instantânea (abaixo de 500 ms), utilizando dados já persistidos sem novas chamadas à IA.

## Fora do escopo

- Processamento de pagamentos, planos de assinatura ou cobrança de usuários.
- Integração direta com APIs de supermercados reais para compra online ou consulta de preços em tempo real (preços serão estimados pela IA ou ajustáveis manualmente).
- Rede social, compartilhamento público de perfis ou feed comunitário de receitas.
- Aplicativo nativo publicado em App Store / Google Play (a v1 será uma aplicação web responsiva local).
- Integração com wearables ou balanças inteligentes (Apple Health, Google Fit, etc.).
- Reconhecimento de alimentos por foto/câmera.
