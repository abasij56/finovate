import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiProviderFactory } from './providers/ai-provider.factory';
import { ChatDto } from './dto/chat.dto';

@Injectable()
export class AiService {
  constructor(
    private readonly providerFactory: AiProviderFactory,
    private readonly config: ConfigService,
  ) {}

  async chat(dto: ChatDto) {
    const provider = this.providerFactory.getProvider();
    const defaultModel = this.config.get<string>(
      'GAPGPT_DEFAULT_MODEL',
      'gpt-4o',
    );

    const messages = [
      ...(dto.context
        ? [{ role: 'system' as const, content: dto.context }]
        : []),
      { role: 'user' as const, content: dto.prompt },
    ];

    return provider.chatCompletion({
      model: dto.model ?? defaultModel,
      messages,
      temperature: dto.temperature,
    });
  }
}
