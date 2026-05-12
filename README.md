# NotB3

NotB3 é um sistema de monitoramento de ativos da bolsa desenvolvido em Python. O projeto utiliza a API da Brapi para acompanhar ações da B3, armazenar dados em banco SQL e enviar alertas automáticos por email quando ocorrerem oscilações relevantes no mercado.

O objetivo do projeto é fornecer uma estrutura simples e funcional para monitoramento automatizado de ativos financeiros, servindo também como ambiente de estudo para APIs, automação, workers contínuos, banco de dados, FastAPI e deploy cloud.

---

# Funcionalidades

* Consulta de ativos da bolsa em tempo real
* Monitoramento automático de oscilações
* Envio automático de alertas por email
* Cadastro de usuários e tickers
* Histórico de preços
* Integração com banco SQL
* API REST com FastAPI
* Estrutura preparada para deploy em nuvem

---

# Tecnologias Utilizadas

* Python
* FastAPI
* SQLite
* PostgreSQL / Supabase
* Requests
* SMTP
* dotenv
* Uvicorn
* Brapi API

---

# Estrutura do Projeto

```txt
NotB3/
│
├── api.py
├── alert_engine.py
├── database.py
├── main.py
├── dados.db
├── .env
├── .gitignore
└── requirements.txt
```

---

# Como Rodar Localmente

## 1. Clonar o Repositório

```bash
git clone https://github.com/SEU_USUARIO/NotB3.git
```

```bash
cd NotB3
```

---

## 2. Criar Ambiente Virtual

### Windows

```bash
python -m venv .venv
```

```bash
.venv\Scripts\activate
```

### Linux / Mac

```bash
python3 -m venv .venv
```

```bash
source .venv/bin/activate
```

---

## 3. Instalar Dependências

```bash
pip install -r requirements.txt
```

Caso o arquivo requirements.txt ainda não exista:

```bash
pip install fastapi uvicorn requests python-dotenv psycopg2-binary
```

---

# Configuração do Arquivo .env

Crie um arquivo chamado:

```txt
.env
```

Exemplo:

```env
EMAIL_USER=seuemail@gmail.com
EMAIL_APP_PASSWORD=sua_senha_de_app
BRAPI_TOKEN=seu_token_brapi
DATABASE_URL=sua_connection_string
```

---

# Configuração do Gmail

Para envio de emails funcionar:

1. Ative autenticação em duas etapas na conta Google
2. Gere uma senha de app
3. Utilize a senha gerada no campo:

```env
EMAIL_APP_PASSWORD=
```

---

# Configuração do Banco de Dados

## SQLite (Local)

O projeto já cria automaticamente as tabelas necessárias:

* users
* historico

Basta executar:

```bash
python database.py
```

---

## Supabase / PostgreSQL (Cloud)

Crie um projeto no Supabase.

No SQL Editor execute:

```sql
create table users (
  id serial primary key,
  email text not null,
  ticker text not null
);

create table historico (
  id serial primary key,
  ticker text,
  data bigint,
  fechamento numeric
);
```

Depois copie a connection string do projeto e adicione ao `.env`.

---

# Executando a API

Inicie o servidor FastAPI:

```bash
uvicorn api:app --reload
```

Acesse:

```txt
http://127.0.0.1:8000/docs
```

A documentação interativa da API será exibida automaticamente.

---

# Executando o Worker

O worker é responsável por:

* consultar preços
* calcular variações
* enviar emails

Execute:

```bash
python alert_engine.py
```

O sistema ficará monitorando automaticamente os ativos cadastrados.

---

# Funcionamento do Sistema

Fluxo básico:

```txt
Usuário → API → Banco de Dados → Worker → Email
```

1. Usuário realiza cadastro
2. API salva email e ticker
3. Worker consulta o banco
4. Sistema verifica variações
5. Email é enviado automaticamente

---

# Exemplo de Tickers

* PETR4
* VALE3
* ITUB4
* BBAS3
* WEGE3
* BBDC4
* ABEV3
* RENT3
* SUZB3
* GGBR4

---

# Deploy

Estrutura recomendada:

| Serviço  | Plataforma      |
| -------- | --------------- |
| Frontend | Vercel          |
| API      | Render / Vercel |
| Worker   | Render Worker   |
| Banco    | Supabase        |

---

# Segurança

Arquivos importantes devem permanecer no `.gitignore`:

```gitignore
.env
.venv/
__pycache__/
dados.db
```

Nunca exponha:

* tokens
* senhas
* connection strings
* emails

---

# Melhorias Futuras

* Frontend web completo
* Dashboard de ativos
* Painel administrativo
* Filtros de volatilidade
* Notificações em tempo real
* Suporte a múltiplos mercados
* Sistema de autenticação
* Histórico gráfico
* Deploy automatizado

---

# Objetivo do Projeto

O projeto foi criado com foco em aprendizado prático e evolução técnica em:

* Backend
* APIs
* Banco de dados
* Deploy cloud
* Automação
* Workers contínuos
* Integração entre serviços

Além disso, o NotB3 busca evoluir para uma plataforma simples e acessível de monitoramento financeiro automatizado.

---

# Licença

Este projeto está sob a licença MIT.
Sinta-se à vontade para usar, modificar e distribuir o código conforme necessário, desde que a licença seja mantida.