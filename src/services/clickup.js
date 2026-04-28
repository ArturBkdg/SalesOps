import axios from 'axios';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

const api = axios.create({
  baseURL: 'https://api.clickup.com/api/v2',
  headers: { Authorization: config.clickup.apiToken },
  timeout: 10000
});

export async function getTaskData(taskId) {
  const [taskRes, commentsRes] = await Promise.all([
    api.get(`/task/${taskId}`, {
      params: { include_subtasks: true, custom_fields: true }
    }),
    api.get(`/task/${taskId}/comment`)
  ]);

  return {
    task:     taskRes.data,
    comments: commentsRes.data.comments || []
  };
}

export async function updateTaskComment(taskId, content) {
  logger.info('Saving proposal as comment', { taskId });
  return api.post(`/task/${taskId}/comment`, {
    comment_text: content,
    notify_all: false
  });
}

export async function updateCustomField(taskId, fieldId, value) {
  return api.post(`/task/${taskId}/field/${fieldId}`, { value });
}
