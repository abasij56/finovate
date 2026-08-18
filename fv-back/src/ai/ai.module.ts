import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiRuntimeConfigService } from './ai-runtime-config.service';
import { AIRegistry } from './ai.registry';
import { AiService } from './ai.service';
import { GapGptProvider } from './providers/gapgpt.provider';
import { MockProvider } from './providers/mock.provider';
import { OllamaProvider } from './providers/ollama.provider';
import { OpenAIProvider } from './providers/openai.provider';
import { OpenRouterProvider } from './providers/openrouter.provider';
import { AIRouter } from './router/ai.router';
import { OrganizationsModule } from '../organizations/organizations.module';

@Module({
  imports: [OrganizationsModule],
  controllers: [AiController],
  providers: [
    AiRuntimeConfigService,
    GapGptProvider,
    OpenAIProvider,
    OpenRouterProvider,
    OllamaProvider,
    MockProvider,
    AIRegistry,
    AIRouter,
    AiService,
  ],
  exports: [AiService, AiRuntimeConfigService, AIRouter],
})
export class AiModule {}
