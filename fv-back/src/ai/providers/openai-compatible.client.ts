import { Logger } from '@nestjs/common';
import { AIProviderType } from '../constants/ai-provider.type';
import { AIProviderException } from '../exceptions/ai-provider.exception';
import {
  AiChatCompletionParams,
  AiChatCompletionResult,
} from '../interfaces/ai-provider.interface';

const RETRYABLE_HTTP_STATUSES = new Set([429, 500, 502, 503, 504]);

interface OpenAiCompatibleResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  model?: string;
  error?: {
    message?: string;
  };
}

export interface OpenAiCompatibleRequest {
  provider: AIProviderType;
  baseUrl: string;
  apiKey: string;
  params: AiChatCompletionParams;
  /** Optional second model if primary fails after retries */
  fallbackModel?: string;
  maxRetries?: number;
  extraHeaders?: Record<string, string>;
  logger?: Logger;
}

/**
 * Shared HTTP client for OpenAI-compatible chat completions
 * (OpenAI, OpenRouter, GapGPT, …).
 */
export async function openAiCompatibleChatCompletion(
  input: OpenAiCompatibleRequest,
): Promise<AiChatCompletionResult> {
  const maxRetries = Math.max(1, input.maxRetries ?? 2);
  const logger = input.logger;
  const models = [input.params.model];
  if (
    input.fallbackModel?.trim() &&
    input.fallbackModel.trim() !== input.params.model
  ) {
    models.push(input.fallbackModel.trim());
  }

  let lastError: AIProviderException | null = null;

  for (const model of models) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await executeOnce({
          ...input,
          params: { ...input.params, model },
        });
      } catch (error) {
        if (!(error instanceof AIProviderException)) {
          throw error;
        }
        lastError = error;
        const retryable = isRetryableMessage(error.message);
        if (!retryable || attempt === maxRetries) {
          break;
        }
        const delayMs = Math.min(10_000, 1000 * 2 ** (attempt - 1));
        logger?.warn(
          `${input.provider} retry ${attempt}/${maxRetries} (model=${model}) in ${delayMs}ms`,
        );
        await sleep(delayMs);
      }
    }
    if (models.length > 1 && model === models[0]) {
      logger?.warn(
        `${input.provider} primary model failed; trying fallbackModel=${models[1]}`,
      );
    }
  }

  throw (
    lastError ??
    new AIProviderException(
      `${input.provider} request failed`,
      input.provider,
    )
  );
}

async function executeOnce(
  input: OpenAiCompatibleRequest,
): Promise<AiChatCompletionResult> {
  const url = `${input.baseUrl.replace(/\/$/, '')}/chat/completions`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${input.apiKey}`,
      ...(input.extraHeaders ?? {}),
    },
    body: JSON.stringify({
      model: input.params.model,
      messages: input.params.messages,
      temperature: input.params.temperature ?? 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    input.logger?.error(
      `${input.provider} API error: ${response.status} ${errorText}`,
    );
    throw new AIProviderException(
      `${input.provider} request failed (${response.status})`,
      input.provider,
    );
  }

  const data = (await response.json()) as OpenAiCompatibleResponse;
  if (data.error?.message) {
    throw new AIProviderException(data.error.message, input.provider);
  }

  return {
    content:
      data.choices?.[0]?.message?.content ??
      'No content returned from AI provider',
    model: data.model ?? input.params.model,
    provider: input.provider,
  };
}

function isRetryableMessage(message: string): boolean {
  for (const status of RETRYABLE_HTTP_STATUSES) {
    if (message.includes(`(${status})`)) return true;
  }
  return false;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
