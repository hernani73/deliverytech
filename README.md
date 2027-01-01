# 📦 DeliveryTech API

[![CI](https://github.com/hernani73/deliverytech/actions/workflows/ci.yml/badge.svg)](https://github.com/hernani73/deliverytech/actions/workflows/ci.yml)

API RESTful desenvolvida com Spring Boot 3 e Java 21 para gerenciar um sistema de delivery completo. Este projeto simula as funcionalidades principais de plataformas como iFood e Uber Eats, incluindo autenticação JWT, cache, monitoramento e integração contínua.

---

## 🚀 Funcionalidades

- Cadastro e login de usuários com JWT
- Controle de acesso por perfis (CLIENTE, RESTAURANTE, ADMIN, ENTREGADOR)
- Cadastro de clientes, restaurantes, produtos e pedidos
- Listagem de produtos por restaurante
- Criação de pedidos com itens e cálculo do total
- Atualização de status de pedido
- Cache com Spring Cache
- Testes automatizados com JUnit e Mockito
- Documentação com Swagger/OpenAPI
- Banco de dados em memória com H2
- Containerização com Docker e orquestração com Docker Compose
- Integração contínua com GitHub Actions (testes a cada push)

---

## 🧪 Tecnologias Utilizadas

- Java 21
- Spring Boot 3.5.x
- Spring Data JPA
- Spring Security + JWT
- Spring Validation
- H2 Database
- SpringDoc OpenAPI (Swagger)
- Docker + Docker Compose
- JUnit 5 + Mockito

---

## 📄 Documentação da API

Acesse via Swagger:

```
http://localhost:8080/swagger-ui.html
```

---

## ⚙️ Como Rodar o Projeto

### 🔧 Pré-requisitos

- Java 21 ou superior
- Maven
- Docker e Docker Compose (opcional)

### 🔐 Variáveis de ambiente

| Variável | Obrigatória | Descrição |
| :--- | :--- | :--- |
| `JWT_SECRET` | Em produção | Chave de assinatura dos tokens (mínimo 32 caracteres). Sem ela, a API gera uma chave aleatória a cada inicialização e os tokens deixam de valer ao reiniciar. |
| `ADMIN_EMAIL` e `ADMIN_PASSWORD` | Não | Criam o administrador ao iniciar (senha com no mínimo 12 caracteres). O cadastro público cria apenas contas de cliente. |
| `MAIL_HOST` | Em produção | Servidor SMTP. Com ele, contas novas precisam confirmar o e-mail; sem ele, entram direto. |
| `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` | Com `MAIL_HOST` | Acesso ao SMTP (porta 587 por padrão, com TLS). |
| `MAIL_FROM` | Com `MAIL_HOST` | Endereço que aparece como remetente. |
| `APP_URL` | Em produção | Endereço público do front end, usado no link de confirmação. |
| `FORWARD_HEADERS` | Atrás de proxy | Use `native` para o limite de tentativas enxergar o IP de cada pessoa, e não o do proxy. |
| `H2_CONSOLE_ENABLED` | Não | `true` liga o console do H2 em `/h2-console` (use só localmente). |

### 🖥️ Via Maven

```bash
git clone https://github.com/hernani73/deliverytech.git
cd deliverytech
export JWT_SECRET="troque-por-uma-chave-longa-com-32-caracteres-ou-mais"
mvn spring-boot:run
```

### 🐳 Via Docker

```bash
echo 'JWT_SECRET=troque-por-uma-chave-longa-com-32-caracteres-ou-mais' > .env
docker compose up --build
```

### 🎨 Front end

Com a API rodando em `http://localhost:8080`, em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173`. Mais detalhes em [`frontend/README.md`](frontend/README.md).

### ✅ Testes

```bash
mvn test
```

---

## 🧪 Endpoints de Teste

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/clientes`
- `POST /api/pedidos`

---

## 🛡️ Segurança

- Senhas com BCrypt e sessões stateless com JWT assinado por `JWT_SECRET`
- Limite de 5 senhas erradas por conta e IP a cada 15 minutos (contagem em memória, por instância)
- Confirmação de e-mail com link de uso único, válido por 24 horas
- Autorização por perfil em cada grupo de rotas (`SecurityConfig`)
- Cada cliente acessa somente o próprio cadastro e só faz pedidos em seu nome; listar e desativar clientes exige ADMIN
- Actuator: só `/actuator/health` e `/actuator/info` são públicos; métricas exigem perfil ADMIN
- Console do H2 desligado por padrão

---


## 📬 Contato

[[LinkedIn](https://www.linkedin.com/in/hernani-godinho-de-souza-6a94bab/)] - [[GitHub](https://github.com/hernani73)]
