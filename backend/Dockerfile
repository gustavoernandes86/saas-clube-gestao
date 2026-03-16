FROM python:3.10-slim

WORKDIR /app

# Instala dependências do sistema necessárias para o aiomysql/cryptography se necessário
RUN apt-get update && apt-get install -y build-essential pkg-config default-libmysqlclient-dev && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copia o código fonte
COPY shared/ ./shared/
COPY services/ ./services/

# A porta será exposta no docker-compose
EXPOSE 8000

# O comando de inicialização será injetado pelo docker-compose (dependendo de qual serviço está rodando)
CMD ["uvicorn", "services.auth_service.main:app", "--host", "0.0.0.0", "--port", "8000"]
