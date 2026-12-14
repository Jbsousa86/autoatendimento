# Hero's Burger - Totem e Cardápio Online 🍔

Sistema completo de autoatendimento, gestão de pedidos, PDV e cardápio online desenvolvido em React + Supabase.

## 🚀 Funcionalidades
- **Totem de Autoatendimento:** Interface otimizada para telas touch.
- **Cardápio Online / Mobile:** Pedidos via smartphone com integração via WhatsApp.
- **Pagamento Pix:** Página isolada em `/pagamento` para gerar cobranças na API de pagamento.
- **Painel Admin:** Gestão de produtos, relatórios de vendas, operadores de caixa e configurações.
- **Tela da Cozinha:** Gestão de pedidos em tempo real (Realtime).
- **Fidelidade:** Sistema de pontuação por CPF/Telefone.
- **Caixa/PDV:** Interface para lançamentos manuais no balcão e impressão de cupons via Bluetooth/Térmica.

## 🛠️ Como rodar o projeto
1. Clone o repositório.
2. Instale as dependências com `npm install`.
3. Crie um arquivo `.env` baseado no `.env.example` e insira suas credenciais do Supabase.
4. Rode o projeto com `npm run dev`.

### Página de pagamento Pix

Configure `VITE_PAYMENT_API_URL` com a URL completa do endpoint público `POST /gerar-pix`. A página `/pagamento` envia `valor`, `pedidoId`, `cliente` e `cpfCnpj`, e exibe o QR Code/código Pix retornado pela API, sem redirecionar para uma página do Asaas. Para cobrar a partir de uma mesa, use `/mesa/:tableId/pagamento` (por exemplo, `/mesa/12/pagamento`); o identificador do pedido inclui a mesa e um timestamp. A tela informa a expiração de 2 minutos, mostra a contagem regressiva e recarrega ao expirar para limpar os dados. O endpoint deve permitir requisições CORS da origem do app.