import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import {
  AIProviderType,
  SUPPORTED_AI_PROVIDERS,
} from './constants/ai-provider.type';
import { AITaskType } from './constants/ai-task.type';
import { normalizeAIProviderType } from './router/resolve-ai-provider';

export interface StoredAiProviderConfig {
  isEnabled: boolean;
  apiKey: string | null;
  baseUrl: string | null;
  model: string | null;
  fallbackModel: string | null;
  maxRetries: number | null;
}

export type AiProviderConfigField =
  | 'apiKey'
  | 'baseUrl'
  | 'model'
  | 'fallbackModel'
  | 'maxRetries';

const AI_SETTING_ID = 'default';

@Injectable()
export class AiRuntimeConfigService implements OnModuleInit {
  private readonly logger = new Logger(AiRuntimeConfigService.name);

  private defaultProvider: AIProviderType = AIProviderType.GAPGPT;
  private taskOverrides = new Map<AITaskType, AIProviderType>();
  private providerConfigs = new Map<AIProviderType, StoredAiProviderConfig>();

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.refresh();
  }

  async refresh(): Promise<void> {
    const envDefault = normalizeAIProviderType(
      this.configService.get<string>('AI_DEFAULT_PROVIDER', AIProviderType.GAPGPT),
    );

    const setting = await this.prisma.aiSetting.findUnique({
      where: { id: AI_SETTING_ID },
    });

    this.defaultProvider = setting
      ? normalizeAIProviderType(setting.defaultProvider)
      : envDefault;

    const storedProviders = await this.prisma.aiProviderConfig.findMany();
    this.providerConfigs.clear();

    for (const row of storedProviders) {
      const provider = row.provider as AIProviderType;
      if (!SUPPORTED_AI_PROVIDERS.includes(provider)) {
        continue;
      }

      this.providerConfigs.set(provider, {
        isEnabled: row.isEnabled,
        apiKey: row.apiKey,
        baseUrl: row.baseUrl,
        model: row.model,
        fallbackModel: row.fallbackModel,
        maxRetries: row.maxRetries,
      });
    }

    const storedOverrides = await this.prisma.aiTaskProviderOverride.findMany();
    this.taskOverrides.clear();

    for (const row of storedOverrides) {
      if (!row.provider) {
        continue;
      }

      const task = row.task as AITaskType;
      if (!Object.values(AITaskType).includes(task)) {
        continue;
      }

      this.taskOverrides.set(task, normalizeAIProviderType(row.provider));
    }

    this.logger.log(
      `AI runtime config loaded (defaultProvider=${this.defaultProvider}, taskOverrides=${this.taskOverrides.size})`,
    );
  }

  getDefaultProvider(): AIProviderType {
    return this.defaultProvider;
  }

  getTaskProviderMap(): Partial<Record<AITaskType, AIProviderType>> {
    const map: Partial<Record<AITaskType, AIProviderType>> = {};
    for (const [task, provider] of this.taskOverrides) {
      map[task] = provider;
    }
    return map;
  }

  isProviderEnabled(provider: AIProviderType): boolean {
    const stored = this.providerConfigs.get(provider);
    return stored?.isEnabled ?? true;
  }

  resolveString(
    provider: AIProviderType,
    field: Exclude<AiProviderConfigField, 'maxRetries'>,
    envKey: string,
    fallback = '',
  ): string {
    const stored = this.providerConfigs.get(provider);
    const dbValue = stored?.[field];

    if (typeof dbValue === 'string' && dbValue.trim()) {
      return dbValue.trim();
    }

    const envValue = this.configService.get<string>(envKey);
    if (typeof envValue === 'string' && envValue.trim()) {
      return envValue.trim();
    }

    return fallback;
  }

  resolveNumber(
    provider: AIProviderType,
    envKey: string,
    fallback: number,
  ): number {
    const stored = this.providerConfigs.get(provider);
    if (typeof stored?.maxRetries === 'number' && stored.maxRetries >= 0) {
      return stored.maxRetries;
    }

    const envValue = this.configService.get<number>(envKey);
    if (typeof envValue === 'number' && envValue >= 0) {
      return envValue;
    }

    return fallback;
  }

  getStoredProviderConfig(
    provider: AIProviderType,
  ): StoredAiProviderConfig | undefined {
    return this.providerConfigs.get(provider);
  }

  getEffectiveApiKey(
    provider: AIProviderType,
    envKey: string,
  ): string | undefined {
    const value = this.resolveString(provider, 'apiKey', envKey, '');
    return value || undefined;
  }
}
