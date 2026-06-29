import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiProvider } from '../interfaces/ai-provider.interface';
import { GapGptProvider } from './gapgpt.provider';

@Injectable()
export class AiProviderFactory {
  constructor(
    private readonly config: ConfigService,
    private readonly gapGptProvider: GapGptProvider,
  ) {}

  getProvider(name?: string): AiProvider {
    const providerName =
      name ?? this.config.get<string>('AI_DEFAULT_PROVIDER', 'gapgpt');

    switch (providerName.toLowerCase()) {
      case 'gapgpt':
        return this.gapGptProvider;
      default:
        throw new BadRequestException(`Unknown AI provider: ${providerName}`);
    }
  }
}
