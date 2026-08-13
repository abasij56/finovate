import {
  AIProviderType,
  SUPPORTED_AI_PROVIDERS,
} from '../constants/ai-provider.type';
import { AITaskType } from '../constants/ai-task.type';

export const AI_PROVIDER_RESOLUTION_REASON = {
  EXPLICIT_OVERRIDE: 'explicit_override',
  TASK_MAP: 'task_map',
  DEFAULT_PROVIDER: 'default_provider',
} as const;

export interface AIProviderDecision {
  provider: AIProviderType;
  reason: string;
}

export function normalizeAIProviderType(value: string): AIProviderType {
  const normalized = value.toLowerCase() as AIProviderType;

  if (!SUPPORTED_AI_PROVIDERS.includes(normalized)) {
    throw new Error(
      `Unsupported AI provider "${value}". Supported: ${SUPPORTED_AI_PROVIDERS.join(', ')}`,
    );
  }

  return normalized;
}

/**
 * Priority:
 * 1. explicit provider override (request)
 * 2. taskProviderMap[task] when configured
 * 3. defaultProvider from admin settings or AI_DEFAULT_PROVIDER
 */
export function resolveAIProviderDecision(
  task: AITaskType | undefined,
  provider: AIProviderType | undefined,
  defaultProvider: AIProviderType,
  taskProviderMap: Partial<Record<AITaskType, AIProviderType>> = {},
): AIProviderDecision {
  if (provider) {
    return {
      provider: normalizeAIProviderType(provider),
      reason: AI_PROVIDER_RESOLUTION_REASON.EXPLICIT_OVERRIDE,
    };
  }

  if (task && taskProviderMap[task] !== undefined) {
    return {
      provider: taskProviderMap[task]!,
      reason: AI_PROVIDER_RESOLUTION_REASON.TASK_MAP,
    };
  }

  return {
    provider: defaultProvider,
    reason: AI_PROVIDER_RESOLUTION_REASON.DEFAULT_PROVIDER,
  };
}
