FROM node:20-alpine

WORKDIR /app

COPY package.json yarn.lock* ./

RUN yarn install

COPY . .

# Expõe a porta do Vite (padrão 5173)
EXPOSE 5173

# Rodar no modo dev para manter o HMR se montarmos volumes futuramente,
# mas para Docker puro, usamos --host para permitir conexões externas
CMD ["yarn", "dev", "--host"]
