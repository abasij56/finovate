import { apiRequest } from './client';
import { AiChatResponse } from './types';
import type { AIProviderType, AITaskType } from './admin-ai-settings.types';

export const aiApi = {
  chat(payload: {
    prompt: string;
    model?: string;
    context?: string;
    temperature?: number;
    task?: AITaskType;
    provider?: AIProviderType;
  }) {
    return apiRequest<AiChatResponse>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
