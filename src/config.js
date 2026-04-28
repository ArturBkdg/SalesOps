import 'dotenv/config';

export const config = {
  port: process.env.PORT || 3000,
  clickup: {
    apiToken:      process.env.CLICKUP_API_TOKEN,
    webhookSecret: process.env.CLICKUP_WEBHOOK_SECRET
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY,
    model:  'claude-opus-4-7'
  }
};

// Validação de variáveis obrigatórias na inicialização
const required = [
  ['CLICKUP_API_TOKEN',      config.clickup.apiToken],
  ['CLICKUP_WEBHOOK_SECRET', config.clickup.webhookSecret],
  ['ANTHROPIC_API_KEY',      config.anthropic.apiKey]
];

for (const [name, value] of required) {
  if (!value) throw new Error(`Variável de ambiente obrigatória não definida: ${name}`);
}
