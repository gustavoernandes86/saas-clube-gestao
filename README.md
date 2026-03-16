# 🛡️ ClubeGestão — Sistema SaaS Multi-inquilino de Gestão de Clubes

O **ClubeGestão** é uma plataforma SaaS (Software as a Service) modular desenvolvida para automatizar a administração de clubes, associações e agremiações. O sistema permite a gestão de sócios, planos de assinatura, cobranças recorrentes e controle de acesso da equipe administrativa.

![Arquitetura Microserviços](https://img.shields.io/badge/Architecture-Microservices-blue)
![Python](https://img.shields.io/badge/Python-3.10+-yellow?logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-Framework-green?logo=fastapi)
![React](https://img.shields.io/badge/React-Vite-blue?logo=react)
![Docker](https://img.shields.io/badge/Docker-Ready-blue?logo=docker)

## 🚀 Funcionalidades Principais

*   **🏢 Multi-Clube (Multi-tenant):** Cada clube possui sua base de dados isolada, garantindo privacidade e segurança.
*   **👤 Gestão de Sócios:** Cadastro completo de associados, histórico de pagamentos e status de adimplência.
*   **📄 Planos de Assinatura:** Criação e gestão de planos (Diamante, Ouro, Prata, etc) com preços configuráveis.
*   **💳 Faturamento Automático:** Geração de faturas via processamento em background (Redis) assim que um sócio é cadastrado.
*   **🔒 Controle de Acesso (RBAC):** Hierarquia de permissões entre **Administradores** (visão total) e **Funcionários** (acesso restrito ao operacional).
*   **📊 Dashboard Inteligente:** Gráficos em tempo real sobre faturamento, crescimento de sócios e taxa de inadimplência.
*   **🧱 Containerização:** Stack completa rodando em Docker para facilidade de deploy e desenvolvimento.

## 🛠️ Stack Tecnológica

### Backend (Python/FastAPI)
- **FastAPI:** Framework moderno e de alta performance.
- **SQLAlchemy:** ORM para interação com MySQL.
- **PyJWT:** Segurança e autenticação via tokens JWT.
- **Redis:** Mensageria e processamento de tarefas em background (Pub/Sub).
- **MySQL:** Banco de dados relacional robusto.

### Frontend (React/Javascript)
- **React + Vite:** Interface rápida e reativa.
- **Vanilla CSS:** Design exclusivo e responsivo sem frameworks utilitários pesados.
- **Lucide-React:** Set de ícones modernos.
- **Axios:** Integração simplificada com as APIs.

### Infraestrutura
- **Docker & Docker Compose:** Orquestração de serviços.
- **Nginx (API Gateway):** Ponto único de entrada e roteamento de serviços.

## 📦 Como Rodar o Projeto

**Pré-requisitos:**
- Docker e Docker Compose instalados.

1.  **Clone o repositório:**
    ```bash
    git clone https://github.com/gustavoernandes86/saas-clube-gestao.git
    cd saas-clube-gestao
    ```

2.  **Suba os containers:**
    ```bash
    docker compose -f backend/docker-compose.yml up -d
    ```

3.  **Acesse a aplicação:**
    - Portal Web: `http://localhost:8080`
    - API Gateway: `http://localhost:8080/api/`

---

## 👥 Contribuição

Este projeto foi desenvolvido como uma solução robusta para gestão associativa. Sinta-se à vontade para abrir Issues ou enviar Pull Requests.

---
**Desenvolvido com ❤️ por Gustavo Ernandes**
