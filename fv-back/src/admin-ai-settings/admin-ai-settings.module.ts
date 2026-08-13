import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { AuthModule } from '../auth/auth.module';
import { AdminAiSettingsController } from './admin-ai-settings.controller';
import { AdminAiSettingsService } from './admin-ai-settings.service';

@Module({
  imports: [AiModule, AuthModule],
  controllers: [AdminAiSettingsController],
  providers: [AdminAiSettingsService],
})
export class AdminAiSettingsModule {}
