import { Injectable } from '@nestjs/common';
import { ChatDto } from './dto/chat.dto';
import { AIRouter } from './router/ai.router';

@Injectable()
export class AiService {
  constructor(private readonly router: AIRouter) {}

  async chat(dto: ChatDto) {
    const messages = [
      ...(dto.context
        ? [{ role: 'system' as const, content: dto.context }]
        : []),
      { role: 'user' as const, content: dto.prompt },
    ];

    const result = await this.router.chatCompletion({
      messages,
      model: dto.model,
      temperature: dto.temperature,
      task: dto.task,
      provider: dto.provider,
    });

    return {
      content: result.content,
      model: result.model,
      provider: result.provider,
      decision: result.decision,
    };
  }
}
