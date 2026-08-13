import { Injectable, Logger } from '@nestjs/common';
import { AiRuntimeConfigService } from '../ai-runtime-config.service';
import { AIProviderType } from '../constants/ai-provider.type';
import {
  AiChatCompletionParams,
  AiChatCompletionResult,
  AiProvider,
} from '../interfaces/ai-provider.interface';

/** Stub — registered for admin config; wire to local Ollama when needed. */
@Injectable()
export class OllamaProvider implements AiProvider {
  readonly name = AIProviderType.OLLAMA;
  private readonly logger = new Logger(OllamaProvider.name);

  constructor(private readonly runtimeConfig: AiRuntimeConfigService) {}

  async chatCompletion(
    params: AiChatCompletionParams,
  ): Promise<AiChatCompletionResult> {
    const baseUrl = this.runtimeConfig.resolveString(
      AIProviderType.OLLAMA,
      'baseUrl',
      'OLLAMA_BASE_URL',
      'http://127.0.0.1:11434',
    );

    this.logger.warn(
      `OllamaProvider is a stub (baseUrl=${baseUrl}) — returning placeholder response`,
    );

    return {
      content: `[Ollama stub @ ${baseUrl}] ${params.messages.at(-1)?.content?.slice(0, 200) ?? ''}`,
      model: params.model,
      provider: this.name,
    };
  }
}
