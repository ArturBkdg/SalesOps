import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

const client = new Anthropic({ apiKey: config.anthropic.apiKey });

const SYSTEM_PROMPT = `Você é um especialista em elaboração de propostas comerciais jurídicas.
Suas propostas são:
- Profissionais, objetivas e persuasivas
- Estruturadas com seções claras e bem definidas
- Escritas em português formal brasileiro
- Focadas no valor entregue ao cliente, não apenas no serviço prestado
- Personalizadas para o cliente e o contexto da demanda

IMPORTANTE: Retorne APENAS a proposta em Markdown. Sem comentários adicionais antes ou depois.`;

export async function generateProposal(context) {
  const userPrompt = `
## Dados para Geração da Proposta

**Cliente:** ${context.cliente}
**Serviços solicitados:** ${context.servicos || 'Não especificado'}
**Valor de referência:** ${context.valor_ref || 'A definir'}
**Prazo estimado:** ${context.prazo || 'A definir'}
**Prioridade:** ${context.prioridade}
**Responsável interno:** ${context.responsavel || 'Não atribuído'}
**Tags:** ${context.tags || 'Nenhuma'}

**Descrição da demanda:**
${context.descricao || 'Sem descrição.'}

**Contexto adicional (comentários internos):**
${context.comentarios || 'Nenhum comentário adicional.'}

---

Gere uma proposta comercial completa com as seguintes seções:
1. Apresentação / Introdução personalizada para o cliente
2. Entendimento da demanda
3. Escopo dos serviços (detalhado)
4. Metodologia de trabalho
5. Investimento e condições de pagamento
6. Prazo de execução
7. Diferenciais e por que nos escolher
8. Próximos passos
9. Validade da proposta (data atual: ${context.data_atual} — validade: 15 dias)
10. Assinatura e dados de contato (use placeholders como [NOME], [EMAIL], [TELEFONE])
`;

  logger.info('Calling Claude API', { cliente: context.cliente, model: config.anthropic.model });

  const response = await client.messages.create({
    model:      config.anthropic.model,
    max_tokens: 4096,
    system: [
      {
        type: 'text',
        text: SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' }
      }
    ],
    messages: [
      { role: 'user', content: userPrompt }
    ]
  });

  return {
    content:       response.content[0].text,
    input_tokens:  response.usage.input_tokens,
    output_tokens: response.usage.output_tokens,
    cached_tokens: response.usage.cache_read_input_tokens ?? 0
  };
}
