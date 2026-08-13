import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { AiRuntimeConfigService } from '../ai-runtime-config.service';
import { AIRegistry } from '../ai.registry';
import { AIProviderType } from '../constants/ai-provider.type';
import { AITaskType } from '../constants/ai-task.type';
import { AIProviderException } from '../exceptions/ai-provider.exception';
import {
  AiChatCompletionResult,
  AiChatMessage,
} from '../interfaces/ai-provider.interface';
import {
  AIProviderDecision,
  resolveAIProviderDecision,
} from './resolve-ai-provider';

export interface AiRouterChatInput {
  messages: AiChatMessage[];
  model?: string;
  temperature?: number;
  task?: AITaskType;
  provider?: AIProviderType;
}

@Injectable()
export class AIRouter {
  private readonly logger = new Logger(AIRouter.name);

  constructor(
    private readonly registry: AIRegistry,
    private readonly runtimeConfig: AiRuntimeConfigService,
  ) {}

  async chatCompletion(
    input: AiRouterChatInput,
  ): Promise<AiChatCompletionResult & { decision: AIProviderDecision }> {
    const decision = resolveAIProviderDecision(
      input.task,
      input.provider,
      this.runtimeConfig.getDefaultProvider(),
      this.runtimeConfig.getTaskProviderMap(),
    );

    if (!this.runtimeConfig.isProviderEnabled(decision.provider)) {
      throw new BadRequestException(
        `AI provider "${decision.provider}" is disabled`,
      );
    }

    const provider = this.registry.get(decision.provider);
    const model =
      input.model?.trim() ||
      this.runtimeConfig.resolveString(
        decision.provider,
        'model',
        this.defaultModelEnvKey(decision.provider),
        this.fallbackModel(decision.provider),
      );

    const startedAt = Date.now();
    this.logger.log(
      `AI chat started (provider=${decision.provider}, task=${input.task ?? 'none'}, reason=${decision.reason}, model=${model})`,
    );

    try {
      const result = await provider.chatCompletion({
        model,
        messages: input.messages,
        temperature: input.temperature,
      });
      this.logger.log(
        `AI chat succeeded (provider=${decision.provider}, durationMs=${Date.now() - startedAt})`,
      );
      return { ...result, decision };
    } catch (error) {
      const message =
        error instanceof AIProviderException
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Unknown AI error';
      this.logger.error(
        `AI chat failed (provider=${decision.provider}, durationMs=${Date.now() - startedAt}): ${message}`,
      );
      throw error;
    }
  }

  private defaultModelEnvKey(provider: AIProviderType): string {
    switch (provider) {
      case AIProviderType.GAPGPT:
        return 'GAPGPT_DEFAULT_MODEL';
      case AIProviderType.OPENAI:
        return 'OPENAI_DEFAULT_MODEL';
      case AIProviderType.OPENROUTER:
        return 'OPENROUTER_DEFAULT_MODEL';
      case AIProviderType.OLLAMA:
        return 'OLLAMA_DEFAULT_MODEL';
      default:
        return 'AI_DEFAULT_MODEL';
    }
  }

  private fallbackModel(provider: AIProviderType): string {
    switch (provider) {
      case AIProviderType.GAPGPT:
        return 'gpt-4o';
      case AIProviderType.OPENAI:
        return 'gpt-4o-mini';
      case AIProviderType.OPENROUTER:
        return 'openai/gpt-4o-mini';
      case AIProviderType.OLLAMA:
        return 'llama3.2';
      default:
        return 'mock';
    }
  }
}
