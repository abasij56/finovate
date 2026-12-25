import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiRuntimeConfigService } from '../ai-runtime-config.service';
import { AIProviderType } from '../constants/ai-provider.type';
import { AIProviderException } from '../exceptions/ai-provider.exception';
import {
  AiChatCompletionParams,
  AiChatCompletionResult,
  AiProvider,
} from '../interfaces/ai-provider.interface';
import { openAiCompatibleChatCompletion } from './openai-compatible.client';

/**
 * OpenRouter — OpenAI-compatible API.
 * @see https://openrouter.ai/docs
 */
@Injectable()
export class OpenRouterProvider implements AiProvider {
  readonly name = AIProviderType.OPENROUTER;
  private readonly logger = new Logger(OpenRouterProvider.name);

  constructor(
    private readonly runtimeConfig: AiRuntimeConfigService,
    private readonly configService: ConfigService,
  ) {}

  async chatCompletion(
    params: AiChatCompletionParams,
  ): Promise<AiChatCompletionResult> {
    const apiKey = this.runtimeConfig.getEffectiveApiKey(
      AIProviderType.OPENROUTER,
      'OPENROUTER_API_KEY',
    );
    if (!apiKey) {
      throw new AIProviderException(
        'OPENROUTER_API_KEY is not configured',
        AIProviderType.OPENROUTER,
      );
    }

    const baseUrl = this.runtimeConfig.resolveString(
      AIProviderType.OPENROUTER,
      'baseUrl',
      'OPENROUTER_BASE_URL',
      'https://openrouter.ai/api/v1',
    );
    const fallbackModel = this.runtimeConfig.resolveString(
      AIProviderType.OPENROUTER,
      'fallbackModel',
      'OPENROUTER_FALLBACK_MODEL',
      '',
    );

    const referer =
      this.configService.get<string>('OPENROUTER_HTTP_REFERER')?.trim() ||
      this.configService.get<string>('CORS_ORIGIN')?.trim() ||
      '';
    const appTitle =
      this.configService.get<string>('OPENROUTER_APP_TITLE')?.trim() ||
      'FINOVATE 360';

    return openAiCompatibleChatCompletion({
      provider: AIProviderType.OPENROUTER,
      baseUrl,
      apiKey,
      params,
      fallbackModel: fallbackModel || undefined,
      maxRetries: this.runtimeConfig.resolveNumber(
        AIProviderType.OPENROUTER,
        'OPENROUTER_MAX_RETRIES',
        2,
      ),
      extraHeaders: {
        ...(referer ? { 'HTTP-Referer': referer } : {}),
        'X-Title': appTitle,
      },
      logger: this.logger,
    });
  }
}
