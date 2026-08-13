import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  AIProviderType,
  SUPPORTED_AI_PROVIDERS,
} from './constants/ai-provider.type';
import { AiProvider } from './interfaces/ai-provider.interface';
import { GapGptProvider } from './providers/gapgpt.provider';
import { MockProvider } from './providers/mock.provider';
import { OllamaProvider } from './providers/ollama.provider';
import { OpenAIProvider } from './providers/openai.provider';
import { OpenRouterProvider } from './providers/openrouter.provider';

@Injectable()
export class AIRegistry implements OnModuleInit {
  private readonly logger = new Logger(AIRegistry.name);
  private readonly providers = new Map<AIProviderType, AiProvider>();

  constructor(
    gapGptProvider: GapGptProvider,
    openaiProvider: OpenAIProvider,
    openRouterProvider: OpenRouterProvider,
    ollamaProvider: OllamaProvider,
    mockProvider: MockProvider,
  ) {
    this.register(AIProviderType.GAPGPT, gapGptProvider);
    this.register(AIProviderType.OPENAI, openaiProvider);
    this.register(AIProviderType.OPENROUTER, openRouterProvider);
    this.register(AIProviderType.OLLAMA, ollamaProvider);
    this.register(AIProviderType.MOCK, mockProvider);
  }

  onModuleInit(): void {
    this.logger.log(
      `AI registry initialized (providers=${SUPPORTED_AI_PROVIDERS.join(', ')})`,
    );
  }

  register(type: AIProviderType, provider: AiProvider): void {
    this.providers.set(type, provider);
  }

  get(type: AIProviderType): AiProvider {
    const provider = this.providers.get(type);
    if (!provider) {
      throw new Error(
        `AI provider "${type}" is not registered. Supported: ${SUPPORTED_AI_PROVIDERS.join(', ')}`,
      );
    }
    return provider;
  }
}
