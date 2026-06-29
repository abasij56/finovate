import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { GapGptProvider } from './providers/gapgpt.provider';
import { AiProviderFactory } from './providers/ai-provider.factory';

@Module({
  controllers: [AiController],
  providers: [AiService, GapGptProvider, AiProviderFactory],
  exports: [AiService],
})
export class AiModule {}
