import { Injectable } from '@nestjs/common';
import { AIProviderType } from '../constants/ai-provider.type';
import {
  AiChatCompletionParams,
  AiChatCompletionResult,
  AiProvider,
} from '../interfaces/ai-provider.interface';

@Injectable()
export class MockProvider implements AiProvider {
  readonly name = AIProviderType.MOCK;

  async chatCompletion(
    params: AiChatCompletionParams,
  ): Promise<AiChatCompletionResult> {
    return {
      content: `[Mock] ${params.messages.at(-1)?.content ?? ''}`,
      model: params.model,
      provider: this.name,
    };
  }
}
