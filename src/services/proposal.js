import { getTaskData, updateTaskComment, updateCustomField } from './clickup.js';
import { generateProposal } from './claude.js';
import { logger } from '../utils/logger.js';

function extractTaskContext(task, comments) {
  const customFields = {};
  for (const field of task.custom_fields || []) {
    const key = field.name.toLowerCase().replace(/\s+/g, '_');
    customFields[key] = field.value ?? null;
  }

  const relevantComments = comments
    .filter(c => !c.user?.email?.includes('bot'))
    .slice(-10)
    .map(c => `[${c.user?.username}]: ${c.comment_text}`)
    .join('\n');

  return {
    titulo:      task.name,
    descricao:   task.description || '',
    cliente:     customFields['cliente'] || customFields['company'] || customFields['empresa'] || 'Não informado',
    servicos:    customFields['serviços'] || customFields['services'] || customFields['servicos'] || '',
    valor_ref:   customFields['valor_referência'] || customFields['valor'] || customFields['budget'] || '',
    prazo:       customFields['prazo'] || customFields['deadline'] || '',
    responsavel: task.assignees?.map(a => a.username).join(', ') || '',
    prioridade:  task.priority?.priority || 'normal',
    tags:        task.tags?.map(t => t.name).join(', ') || '',
    comentarios: relevantComments,
    data_atual:  new Date().toLocaleDateString('pt-BR')
  };
}

function cleanProposalContent(rawContent) {
  return rawContent
    .trim()
    .replace(/^```(?:markdown)?\n?/i, '')
    .replace(/\n?```$/i, '')
    .replace(/^\n+/, '');
}

function formatForClickUp(markdown, metadata) {
  const cost = estimateCost(
    metadata.input_tokens,
    metadata.output_tokens,
    metadata.cached_tokens
  );

  const header = [
    `> **Proposta gerada automaticamente** em ${new Date().toLocaleString('pt-BR')}`,
    `> Tokens: ${metadata.input_tokens} entrada / ${metadata.output_tokens} saída / ${metadata.cached_tokens} em cache`,
    `> Custo estimado: ~$${cost} USD`,
    `> ⚠️ **Revisar antes de enviar ao cliente**`,
    ''
  ].join('\n');

  return header + markdown;
}

function estimateCost(inputTokens, outputTokens, cachedTokens = 0) {
  const OPUS_INPUT_COST  = 15.00 / 1_000_000;
  const OPUS_OUTPUT_COST = 75.00 / 1_000_000;
  const cachedCost       = cachedTokens * (OPUS_INPUT_COST * 0.1);
  const regularInput     = (inputTokens - cachedTokens) * OPUS_INPUT_COST;
  const output           = outputTokens * OPUS_OUTPUT_COST;
  return (cachedCost + regularInput + output).toFixed(4);
}

async function withRetry(fn, maxAttempts = 3) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === maxAttempts) throw err;
      const delay = Math.pow(2, attempt) * 1000;
      logger.warn(`Attempt ${attempt} failed, retrying in ${delay}ms`, { error: err.message });
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

export async function handleTaskStatusUpdate(taskId) {
  logger.info('Starting proposal generation', { taskId });

  const { task, comments } = await getTaskData(taskId);

  // Idempotência: evita gerar proposta duplicada
  const proposalField = task.custom_fields?.find(
    f => f.name.toLowerCase().includes('proposta gerada')
  );
  if (proposalField?.value) {
    logger.info('Proposal already generated, skipping', { taskId });
    return;
  }

  const context = extractTaskContext(task, comments);
  logger.info('Context extracted', { taskId, cliente: context.cliente });

  const result = await withRetry(() => generateProposal(context));
  logger.info('Proposal generated', {
    taskId,
    input_tokens:  result.input_tokens,
    output_tokens: result.output_tokens,
    cached_tokens: result.cached_tokens
  });

  const cleanContent = cleanProposalContent(result.content);
  const finalContent = formatForClickUp(cleanContent, result);

  await updateTaskComment(taskId, finalContent);

  if (proposalField) {
    await updateCustomField(taskId, proposalField.id, true);
  }

  logger.info('Proposal saved successfully', { taskId });
}
