import { Injectable, Logger } from '@nestjs/common';
import { AiRuntimeConfigService } from '../ai-runtime-config.service';
import { AIProviderType } from '../constants/ai-provider.type';
import { AIProviderException } from '../exceptions/ai-provider.exception';
import {
  AiChatCompletionParams,
  AiChatCompletionResult,
  AiProvider,
} from '../interfaces/ai-provider.interface';
import { openAiCompatibleChatCompletion } from './openai-compatible.client';

@Injectable()
export class OpenAIProvider implements AiProvider {
  readonly name = AIProviderType.OPENAI;
  private readonly logger = new Logger(OpenAIProvider.name);

  constructor(private readonly runtimeConfig: AiRuntimeConfigService) {}

  async chatCompletion(
    params: AiChatCompletionParams,
  ): Promise<AiChatCompletionResult> {
    const apiKey = this.runtimeConfig.getEffectiveApiKey(
      AIProviderType.OPENAI,
      'OPENAI_API_KEY',
    );
    if (!apiKey) {
      throw new AIProviderException(
        'OPENAI_API_KEY is not configured',
        AIProviderType.OPENAI,
      );
    }

    const baseUrl = this.runtimeConfig.resolveString(
      AIProviderType.OPENAI,
      'baseUrl',
      'OPENAI_BASE_URL',
      'https://api.openai.com/v1',
    );
    const fallbackModel = this.runtimeConfig.resolveString(
      AIProviderType.OPENAI,
      'fallbackModel',
      'OPENAI_FALLBACK_MODEL',
      '',
    );

    return openAiCompatibleChatCompletion({
      provider: AIProviderType.OPENAI,
      baseUrl,
      apiKey,
      params,
      fallbackModel: fallbackModel || undefined,
      maxRetries: this.runtimeConfig.resolveNumber(
        AIProviderType.OPENAI,
        'OPENAI_MAX_RETRIES',
        2,
      ),
      logger: this.logger,
    });
  }
}
