import { Injectable, Logger } from '@nestjs/common';
import { AiRuntimeConfigService } from '../ai-runtime-config.service';
import { AIProviderType } from '../constants/ai-provider.type';
import {
  AiChatCompletionParams,
  AiChatCompletionResult,
  AiProvider,
} from '../interfaces/ai-provider.interface';
import { openAiCompatibleChatCompletion } from './openai-compatible.client';

@Injectable()
export class GapGptProvider implements AiProvider {
  readonly name = AIProviderType.GAPGPT;
  private readonly logger = new Logger(GapGptProvider.name);

  constructor(private readonly runtimeConfig: AiRuntimeConfigService) {}

  async chatCompletion(
    params: AiChatCompletionParams,
  ): Promise<AiChatCompletionResult> {
    const apiKey = this.runtimeConfig.getEffectiveApiKey(
      AIProviderType.GAPGPT,
      'GAPGPT_API_KEY',
    );
    const baseUrl = this.runtimeConfig.resolveString(
      AIProviderType.GAPGPT,
      'baseUrl',
      'GAPGPT_BASE_URL',
      'https://gapgpt.app/api/v1',
    );

    if (!apiKey) {
      this.logger.warn('GapGPT API key not set — returning mock response');
      return {
        content:
          '[Mock AI Response] کلید GapGPT تنظیم نشده است. این یک پاسخ آزمایشی است.\n\n' +
          `Prompt: ${params.messages.at(-1)?.content ?? ''}`,
        model: params.model,
        provider: this.name,
      };
    }

    const fallbackModel = this.runtimeConfig.resolveString(
      AIProviderType.GAPGPT,
      'fallbackModel',
      'GAPGPT_FALLBACK_MODEL',
      '',
    );

    return openAiCompatibleChatCompletion({
      provider: AIProviderType.GAPGPT,
      baseUrl,
      apiKey,
      params,
      fallbackModel: fallbackModel || undefined,
      maxRetries: this.runtimeConfig.resolveNumber(
        AIProviderType.GAPGPT,
        'GAPGPT_MAX_RETRIES',
        2,
      ),
      logger: this.logger,
    });
  }
}
