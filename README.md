Selva Bar - README
Este é o sistema de gestão de comandas do Selva Bar, desenvolvido com foco em performance e simplicidade.

Pré-requisitos
Para rodar este projeto você precisa ter instalado:
Node.js (v18+) e npm.
MySQL
Expo Go no celular.


📦 Dependências do Projeto
Backend (/backend):
express, prisma, cors, dotenv.

Mobile (/mobile):
expo-router, axios, @expo/vector-icons, react-native-safe-area-context.


🚀 Como Rodar o Projeto
1. Configurar o Banco de Dados (Manual)
Certifique-se de que o serviço do seu banco de dados está rodando.

Crie um banco de dados vazio chamado selvabar no seu MySQL/PostgreSQL.

Na pasta /backend, insira o arquivo .env e insira sua string de conexão:
DATABASE_URL="mysql://usuario:senha@localhost:3306/selvabar"


2. Inicializar o Backend
Bash
cd backend
npm install
npx prisma migrate dev --name init
node server.js
O servidor deve rodar na porta 3333.


3. Inicializar o Mobile
Em um novo terminal:

Bash
cd mobile
npm install
npx expo start
Dica: Para o celular enxergar o backend, o IP no arquivo api.js deve ser o IP da sua rede local (ex: 192.168.x.x).

📂 Estrutura de Pastas
backend/: API Express e lógica de servidor.

mobile/: App React Native (Interface em Dark Mode).

prisma/: Schemas de banco de dados e histórico de migrações.
