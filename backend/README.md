# SaaS Clube de Futebol — Backend (Python + Redis + MySQL)

Este repositório contém os microsserviços do backend do sistema de gestão de sócios para clubes (SaaS).

---

## 🧱 Arquitetura

| Serviço       | Container         | Porta interna | Descrição                         |
|---------------|-------------------|---------------|-----------------------------------|
| MySQL 8.0     | `saas_mysql`      | 3306          | Banco de dados relacional         |
| Redis 7       | `saas_redis`      | 6379          | Cache e sessões                   |
| auth_service  | `saas_auth`       | 8000          | Autenticação e JWT                |
| member_service| `saas_member`     | 8000          | Gestão de sócios                  |
| billing_service| `saas_billing`   | 8000          | Cobranças e pagamentos            |
| Nginx Gateway | `saas_gateway`    | **8080**      | API Gateway (entrada única)       |

> O Nginx roteia todas as requisições externas pela porta `8080`.

---

## ✅ Pré-requisitos

Certifique-se de ter instalado na sua máquina:

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (inclui Docker Compose)
- Git

Para rodar os serviços **localmente sem Docker** (opcional):
- Python 3.10+

---

## 🚀 Passo a Passo para Rodar o Backend

### 1. Clone o repositório (se ainda não tiver feito)

```bash
git clone <url-do-repositorio>
cd saas-clube-gestao/backend
```

---

### 2. Suba toda a infraestrutura com Docker Compose

Na pasta `backend/`, execute:

```bash
docker-compose up -d
```

Este comando irá:
- Fazer o **build** da imagem Python dos microsserviços (na primeira execução pode demorar alguns minutos)
- Subir o **MySQL** e aguardar ele ficar saudável (healthcheck automático)
- Subir o **Redis**
- Subir os serviços **auth**, **member** e **billing**
- Subir o **Nginx** como gateway

---

### 3. Verifique se todos os containers estão rodando

```bash
docker-compose ps
```

Você deve ver todos os containers com status `Up` ou `healthy`:

```
saas_mysql     Up (healthy)
saas_redis     Up
saas_auth      Up
saas_member    Up
saas_billing   Up
saas_gateway   Up
```

---

### 4. Acesse o sistema completo

Agora tudo (Front + Back) está unificado pelo **Nginx Gateway** na porta **8080**:

- **Acesse o Sistema:** [http://localhost:8080](http://localhost:8080)

O Nginx roteia as chamadas para o serviço correto:
| Rota | Destino | Descrição |
|------|---------|-----------|
| `/`  | `frontend` | Interface React (Vite) |
| `/api/auth/` | `auth_service` | Autenticação |
| `/api/member/` | `member_service` | Sócios/Planos |
| `/api/billing/` | `billing_service` | Cobranças |

Documentação interativa (Swagger):
- Auth: http://localhost:8080/api/auth/docs
- Member: http://localhost:8080/api/member/docs
- Billing: http://localhost:8080/api/billing/docs


---

### 5. Visualizar logs dos serviços

Para ver os logs de todos os serviços em tempo real:

```bash
docker-compose logs -f
```

Para ver os logs de um serviço específico:

```bash
docker-compose logs -f auth
docker-compose logs -f member
docker-compose logs -f billing
```

---

### 6. Rebuild após alterações no código

Sempre que modificar o código Python, reconstrua as imagens:

```bash
docker-compose up -d --build
```

---

### 7. Parar os serviços

Para parar sem remover os dados:

```bash
docker-compose stop
```

Para parar e **remover os containers** (mantém o volume do banco):

```bash
docker-compose down
```

Para parar, remover containers **e apagar o banco de dados** (volume):

```bash
docker-compose down -v
```

> ⚠️ Use `down -v` com cuidado — apaga todos os dados do MySQL.

---

## 🛠️ Rodando um serviço localmente (sem Docker)

Caso queira rodar um microsserviço diretamente na máquina (útil para debug):

### 1. Crie e ative um ambiente virtual

```bash
python -m venv venv

# Windows
venv\Scripts\activate

# Linux/macOS
source venv/bin/activate
```

### 2. Instale as dependências

```bash
pip install -r requirements.txt
```

### 3. Configure as variáveis de ambiente

Crie um arquivo `.env` na pasta `backend/` (ou exporte manualmente):

```env
DB_USER=saas_user
DB_PASSWORD=saas_password
DB_HOST=localhost
DB_PORT=3306
DB_NAME=saas_clube_db
REDIS_HOST=localhost
REDIS_PORT=6379
```

> Certifique-se de que o MySQL e o Redis já estão rodando via Docker (`docker-compose up -d db redis`).

### 4. Suba o serviço desejado

```bash
# Auth Service
uvicorn services.auth_service.main:app --host 0.0.0.0 --port 8001 --reload

# Member Service
uvicorn services.member_service.main:app --host 0.0.0.0 --port 8002 --reload

# Billing Service
uvicorn services.billing_service.main:app --host 0.0.0.0 --port 8003 --reload
```

Acesse o Swagger em: `http://localhost:8001/docs` (ou na porta que você definiu)

---

## 🔑 Credenciais padrão (desenvolvimento)

| Serviço | Usuário      | Senha          |
|---------|-------------|----------------|
| MySQL   | `saas_user` | `saas_password`|
| MySQL (root) | `root` | `root`        |
| Redis   | —           | sem senha      |

---

## 📁 Estrutura do Projeto

```
backend/
├── docker-compose.yml      # Orquestração de todos os containers
├── Dockerfile              # Imagem base Python para os microsserviços
├── nginx.conf              # Configuração do API Gateway
├── requirements.txt        # Dependências Python
├── shared/                 # Código compartilhado entre serviços
└── services/
    ├── auth_service/       # Serviço de autenticação
    ├── member_service/     # Serviço de sócios
    └── billing_service/    # Serviço de cobranças
```
