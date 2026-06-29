import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AiProvider,
  AiChatCompletionParams,
  AiChatCompletionResult,
} from '../interfaces/ai-provider.interface';

@Injectable()
export class GapGptProvider implements AiProvider {
  readonly name = 'gapgpt';
  private readonly logger = new Logger(GapGptProvider.name);

  constructor(private readonly config: ConfigService) {}

  async chatCompletion(
    params: AiChatCompletionParams,
  ): Promise<AiChatCompletionResult> {
    const apiKey = this.config.get<string>('GAPGPT_API_KEY');
    const baseUrl = this.config.get<string>(
      'GAPGPT_BASE_URL',
      'https://gapgpt.app/api/v1',
    );

    if (!apiKey) {
      this.logger.warn('GAPGPT_API_KEY not set — returning mock response');
      return {
        content:
          '[Mock AI Response] کلید GAPGPT_API_KEY تنظیم نشده است. این یک پاسخ آزمایشی است.\n\n' +
          `Prompt: ${params.messages.at(-1)?.content ?? ''}`,
        model: params.model,
        provider: this.name,
      };
    }

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: params.model,
        messages: params.messages,
        temperature: params.temperature ?? 0.7,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(`GapGPT API error: ${response.status} ${errorText}`);
      throw new Error('AI provider request failed');
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
      model?: string;
    };

    return {
      content:
        data.choices?.[0]?.message?.content ??
        'No content returned from AI provider',
      model: data.model ?? params.model,
      provider: this.name,
    };
  }
}
