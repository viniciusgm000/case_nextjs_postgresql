# Case Técnico PIN
Case técnico para vaga de bolsista no projeto Plataforma de Inteligência em Negócios (PIN) do Observatório Sistema Fiep.

## Contexto
Fornecido dados sintéticos de empresas, setores que as empresas pertencem, transações de comércio exterior destas empresas e cadeia produtiva entre setores. O objetivo deste case foi construir uma aplicação em Next.js com TypeScript com: banco relacional (PostgreSQL ou SQL Server), API com contrato sugerido e duas telas que utilizam desta API para construir gráficos e filtros para análise de indicadores.

Maiores detalhes podem ser encontrados na documentação do case (arquivo pdf neste diretório raiz).

## Utilização

Primeiramente, inicializar e fazer a carga do banco de dados (feita automaticamente na primeira execução):
```bash
cd db && docker compose up -d
```
O banco de dados PostgreSQL é executado em Docker e o Adminer é disponibilizado na seguinte URL:
``
"http://localhost:8080/"
``
As credenciais são:
```bash
POSTGRES_USER="myuser"
POSTGRES_PASSWORD="mypassword"
POSTGRES_DB="mydb"
```

Em seguida, levantar o backend e frontend Next.js, diretamente pelo npm:
```bash
npm install # no diretório raiz
npm run dev # no diretório raiz ou
npm run build && npm run start
```
A API é disponibilizada na seguinte URL:
``
"http://localhost:3000/api/"
``
E segue o contrato sugerido pela documentação. Exemplos:
``
http://localhost:3000/visao-geral?uf=PR&fluxo=exportacao&anoInicio=2024&anoFim=2025 # e
http://localhost:3000/api/cadeia?cnpj=99000010000195&niveis=1
``

O frontend por sua vez, é disponibilizado em:
``
"http://localhost:3000/"
``
Os filtros são salvos na URL permitindo compartilhamento e fácil comparação com a resposta da API, adicionando ``api/`` após a porta do localhost.

## Comandos úteis
```bash
# inicializar database (init e seed na primeira execução)
cd db && docker compose up -d

# executar frontend/backend
npm  run  dev # no diretório raiz

# remover volume do database (útil para levantar uma nova versão limpa em seguida)
docker compose down -v

# executar explain analyze
docker compose exec -T db psql -U myuser -d mydb < {NOME_ARQUIVO}.sql # no diretório db/explain-analyze-output/
```

## Requisitos

### Obrigatórios
- ✅ API: Duas rotas seguindo o contrato e uma rota adicional de listagem de empresas para a pesquisa da Tela Cadeia produtiva
- ✅ Banco de dados relacional PostgreSQL, com escolha justificada abaixo e API consumindo os dados diretamente dele. Carga reproduzível com o comando docker compose. Agregações no banco e sem utilização de ORM. Índices para melhoria de desempenho
- ✅Tela Visão Geral com:
	- ✅ Indicadores
	- ✅ Gráfico de evolução mensal
	- ✅ Gráfico Top 10 setores
	- ✅ Filtros
	- ❌ Filtro cruzado: despriorizado, considerando a maior importância da outra tela
- ✅ Tela Cadeia produtiva
	- ✅ Seleção de empresa em um filtro
	- ✅ Visualização da cadeia do setor da empresa com diagrama Sankey
	- ✅ Exibição de um nível a jusante e um a montante
	- ✅ Destaque às conexões ao passar o cursor do mouse
	- ❌ Informações adicionais ao clicar em um setor : despriorizado devido a complexidade da biblioteca
	- ✅ Lida com caso onde setor aparece como jusante e montante
	- ✅ Implementação com D3.js Sankey
- ✅ Biblioteca da Visão Geral Rechart, provida por Shadcn
- ✅ Estados da interface, lidando com:
	- ✅ Carregamento
	- ✅ Resultado vazio
	- ❌ Erros: tratados pela API, despriorizados por não se apresentarem no front pelo uso normal da aplicação
- ✅ Formatação de números grandes
- ✅ Responsividade (inclusive no diagrama Sankey)
- ✅ Acessibilidade básica
- ❌ Testes: despriorizado em prol de funcionalidades relevantes para clientes
- ✅ README
- ✅ Coleção de requisições: arquivo json gerado pelo Postman na versão 2.1. Para importar, selecionar a opção de mesmo nome ao lado do nome do Workspace atual

### Diferenciais (não obrigatórios)
- ✅ Estado de filtros refletido na URL
- ❌ Exportação em CSV
- ✅ Transições animadas nos gráficos
- ❌ Testes de componentes e ponta a ponta
- ✅ Uso de Tailwind CSS
- ✅ Plano de execução real das consultas principais com explicação abaixo para a escolha dos índices (disponível no diretório ``db/explain-analyze-output/`` com resultado da comparação antes e depois)
- ❌ Opção de exibir dois níveis de profundidade na cadeia produtiva
- ❌ Busca de empresa por razão social ou CNPJ

## Decisões técnicas
Abaixo segue esclarecimentos sobre decisões específicas, como solicitado na documentação do case.
- **Escolha entre (PostgreSQL ou SQL Server)**: Foi optado por utilizar PostgreSQL dada a maior familiaridade com esta ferramenta e pela maior facilidade em fazer a configuração por meio de Docker.
- **Integração com React da visualização da Tela Cadeia produtiva implementada por meio da ferramenta D3.js**: Dado o contexto da biblioteca D3.js e seu plugin D3-Skankey utilizado não ter integração oficial com React, optou-se por seguir um [tutorial](https://www.react-graph-gallery.com/sankey-diagram) que representa quase que 1-pra-1 a solução que se espera para a tela. Além disso, houve diversos problemas com a solução original, que foi feita para uma versão diferente to TypeScript e que não lidava com dados cíclicos. Logo, foi utilizado a ajuda da IA Gemini (a versão web) para resolver estes problemas. Por falta de tempo, a personalização foi feita com a ajuda do Gemini também.
- **Biblioteca gráfica utilizada na Tela Visão Geral**: O projeto foi desenvolvido utilizando a biblioteca de interface Shadcn, devido a familiaridade com a mesma e a velocidade em criar protótipos proporcionada. Dito isso, Shadcn possui componentes para a criação de gráficos. Estes componentes, por sua vez, são desenvolvidos com a versão mais recente da biblioteca Recharts.
- **Justificativa para os índices criados**:
Foram criados 6 índices no schema de maior impacto, com ajuda do Gemini. Os 3 primeiros foram pensados para a consulta da Visão Geral e os 3 últimos para a consulta da Cadeia produtiva. Segue os índices:
```bash
# 1
CREATE  INDEX  CONCURRENTLY idx_ce_fluxo_uf_setor_ano_mes_inc
ON comercio_exterior (fluxo, uf, setor_id, ano, mes)
INCLUDE (valor_usd_fob, cnpj);

# 2
CREATE  INDEX  CONCURRENTLY idx_ce_ano_mes_idx_fluxo_uf_setor
ON comercio_exterior (((ano *  12) + (mes -  1)), fluxo, uf, setor_id)
INCLUDE (valor_usd_fob);

# 3
CREATE  INDEX  CONCURRENTLY idx_ce_uf_fluxo_ano_inc
ON comercio_exterior (uf, fluxo, ano)
INCLUDE (setor_id, valor_usd_fob, cnpj);

# 4
CREATE  INDEX  CONCURRENTLY idx_cadeia_origem_setor_id
ON cadeia (origem_setor_id)
INCLUDE (destino_setor_id, intensidade);

# 5
CREATE  INDEX  CONCURRENTLY idx_cadeia_destino_setor_id
ON cadeia (destino_setor_id)
INCLUDE (origem_setor_id, intensidade);

# 6
CREATE  INDEX  CONCURRENTLY idx_empresas_setor_id_cnpj
ON empresas (setor_id)
INCLUDE (cnpj);
```
1. Relevante para o caso em que a maioria dos parâmetros se mantêm estáticos, com exceção dos filtros anoInicio e anoFim, para análise do KPI Variação Período Anterior
2. Facilitar a filtragem do período anterior para o KPI Variação Período Anterior
3. Melhoria do caso em que todos os setores são apresentados sem o filtro setorId
4. Acelerar a identificação das arestas ``origem_setor_id -> destino_setor_id`` e ``destino_setor_id -> origem_setor_id``
5. Mesma situação apresentada acima 
6. Acelerar a contagem e identificação de empresas em um setor

- **Utilização de ferramentas de IA**: Foi utilizado a versão web do Gemini para resolução de problemas pequenos e pesquisa de forma geral. Algumas partes do projeto foram desenvolvidas com a ajuda desta versão do Gemini, devido ao tempo necessário para implementa-lás à mão e/ou a falta de familiaridade com certos problemas e soluções. São elas:
	- Criação do database: schema, scripts de inicialização e carregamento
	- Queries SQL de agregação complexas, utilizadas para ambas as rotas principais
	- Diagrama Sankey apresentado na Tela Cadeia produtiva