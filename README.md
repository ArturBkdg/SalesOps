# Proposta-Bot

Geração automática de propostas comerciais via ClickUp + Claude API.

## Setup

```bash
cp .env.example .env
# Preencha as variáveis no .env

npm install
npm start
```

## Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `CLICKUP_API_TOKEN` | Token da API do ClickUp (começa com `pk_`) |
| `CLICKUP_WEBHOOK_SECRET` | Secret gerado ao criar o webhook |
| `ANTHROPIC_API_KEY` | Chave da API da Anthropic |
| `PORT` | Porta do servidor (padrão: 3000) |

## Registrar webhook no ClickUp

```bash
curl -X POST https://api.clickup.com/api/v2/team/{TEAM_ID}/webhook \
  -H "Authorization: $CLICKUP_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "endpoint": "https://SEU-DOMINIO.com/webhook/clickup",
    "events": ["taskStatusUpdated"]
  }'
```

## Fluxo

1. Task vai para o status **"Propor"** no ClickUp
2. ClickUp dispara webhook para `/webhook/clickup`
3. Backend busca dados completos da task
4. Claude gera a proposta em Markdown
5. Proposta é salva como comentário na task

## Health check

```
GET /health
```
