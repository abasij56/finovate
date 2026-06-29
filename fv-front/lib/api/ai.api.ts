import { apiRequest } from './client';
import { AiChatResponse } from './types';

export const aiApi = {
  chat(payload: { prompt: string; model?: string; context?: string }) {
    return apiRequest<AiChatResponse>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
