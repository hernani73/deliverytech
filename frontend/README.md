# DeliveryTech: front end

Interface web da DeliveryTech API, em React, TypeScript e Vite.

## Como rodar

Requer Node.js 22.12 ou superior e a API no ar em `http://localhost:8080`.

```bash
npm install
npm run dev
```

Abra `http://localhost:5173`. Para usar uma API em outro endereço:

```bash
API_URL=http://servidor:8080 npm run dev
```

`npm run build` gera os arquivos de produção em `dist/`. O servidor que publicar essa pasta precisa
repassar `/api` para a API e devolver `index.html` nas demais rotas.

## Telas

| Perfil | O que dá para fazer |
| :--- | :--- |
| Cliente | Criar conta, buscar restaurantes, ver o cardápio, montar a comanda, enviar o pedido e acompanhar o andamento |
| Administrador | Cadastrar e editar restaurantes e produtos, marcar produto como esgotado, atualizar o status dos pedidos, editar e desativar clientes |

O cadastro cria apenas contas de cliente. Para ter um administrador, defina `ADMIN_EMAIL` e
`ADMIN_PASSWORD` (mínimo de 12 caracteres) no ambiente antes de iniciar a API e entre com esses dados.

Se a API tiver `MAIL_HOST` definido, a conta nova só entra depois de confirmar o e-mail. O link leva a
`/confirmar` no endereço definido em `APP_URL`.

O banco é em memória: ao reiniciar a API, contas e cadastros são apagados.

## Limites que vêm da API

- Os perfis RESTAURANTE e ENTREGADOR não têm permissão em nenhuma rota de negócio, então não têm telas.
