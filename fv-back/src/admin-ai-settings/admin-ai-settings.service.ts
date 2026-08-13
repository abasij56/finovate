import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { AiRuntimeConfigService } from '../ai/ai-runtime-config.service';
import {
  AIProviderType,
  SUPPORTED_AI_PROVIDERS,
} from '../ai/constants/ai-provider.type';
import {
  AITaskType,
  SUPPORTED_AI_TASKS,
} from '../ai/constants/ai-task.type';
import { AIProviderException } from '../ai/exceptions/ai-provider.exception';
import { AIRouter } from '../ai/router/ai.router';
import { normalizeAIProviderType } from '../ai/router/resolve-ai-provider';
import type {
  AiProviderConfigItemDto,
  AiSettingsResponseDto,
  TestAiConnectionResponseDto,
  UpdateAiSettingsDto,
} from './dto/ai-settings.dto';

const AI_SETTING_ID = 'default';

const PROVIDER_ENV_KEYS: Record<
  AIProviderType,
  {
    apiKey?: string;
    baseUrl?: string;
    model?: string;
    fallbackModel?: string;
    maxRetries?: string;
  }
> = {
  [AIProviderType.GAPGPT]: {
    apiKey: 'GAPGPT_API_KEY',
    baseUrl: 'GAPGPT_BASE_URL',
    model: 'GAPGPT_DEFAULT_MODEL',
    fallbackModel: 'GAPGPT_FALLBACK_MODEL',
    maxRetries: 'GAPGPT_MAX_RETRIES',
  },
  [AIProviderType.OPENAI]: {
    apiKey: 'OPENAI_API_KEY',
    baseUrl: 'OPENAI_BASE_URL',
    model: 'OPENAI_DEFAULT_MODEL',
    fallbackModel: 'OPENAI_FALLBACK_MODEL',
    maxRetries: 'OPENAI_MAX_RETRIES',
  },
  [AIProviderType.OPENROUTER]: {
    apiKey: 'OPENROUTER_API_KEY',
    baseUrl: 'OPENROUTER_BASE_URL',
    model: 'OPENROUTER_DEFAULT_MODEL',
    fallbackModel: 'OPENROUTER_FALLBACK_MODEL',
    maxRetries: 'OPENROUTER_MAX_RETRIES',
  },
  [AIProviderType.OLLAMA]: {
    baseUrl: 'OLLAMA_BASE_URL',
    model: 'OLLAMA_DEFAULT_MODEL',
  },
  [AIProviderType.MOCK]: {},
};

@Injectable()
export class AdminAiSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly runtimeConfig: AiRuntimeConfigService,
    private readonly aiRouter: AIRouter,
  ) {}

  async getSettings(): Promise<AiSettingsResponseDto> {
    const envDefault = normalizeAIProviderType(
      this.configService.get<string>(
        'AI_DEFAULT_PROVIDER',
        AIProviderType.GAPGPT,
      ),
    );

    const setting = await this.prisma.aiSetting.findUnique({
      where: { id: AI_SETTING_ID },
    });

    const storedProviders = await this.prisma.aiProviderConfig.findMany();
    const providerMap = new Map(
      storedProviders.map((row) => [row.provider as AIProviderType, row]),
    );

    const storedOverrides = await this.prisma.aiTaskProviderOverride.findMany();
    const overrideMap = new Map(
      storedOverrides.map((row) => [row.task as AITaskType, row.provider]),
    );

    const providers = SUPPORTED_AI_PROVIDERS.filter(
      (provider) => provider !== AIProviderType.MOCK,
    ).map((provider) =>
      this.buildProviderItem(provider, providerMap.get(provider)),
    );

    const taskOverrides = SUPPORTED_AI_TASKS.map((task) => ({
      task,
      provider: overrideMap.get(task)
        ? normalizeAIProviderType(overrideMap.get(task)!)
        : null,
    }));

    return {
      defaultProvider: setting
        ? normalizeAIProviderType(setting.defaultProvider)
        : envDefault,
      providers,
      taskOverrides,
      supportedProviders: SUPPORTED_AI_PROVIDERS.filter(
        (provider) => provider !== AIProviderType.MOCK,
      ),
      supportedTasks: [...SUPPORTED_AI_TASKS],
    };
  }

  async updateSettings(
    dto: UpdateAiSettingsDto,
  ): Promise<AiSettingsResponseDto> {
    const defaultProvider = normalizeAIProviderType(dto.defaultProvider);

    if (dto.providers.some((item) => item.provider === AIProviderType.MOCK)) {
      throw new BadRequestException('Mock provider cannot be configured');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.aiSetting.upsert({
        where: { id: AI_SETTING_ID },
        create: {
          id: AI_SETTING_ID,
          defaultProvider,
        },
        update: {
          defaultProvider,
        },
      });

      for (const item of dto.providers) {
        const existing = await tx.aiProviderConfig.findUnique({
          where: { provider: item.provider },
        });

        const data: {
          isEnabled?: boolean;
          apiKey?: string | null;
          baseUrl?: string | null;
          model?: string | null;
          fallbackModel?: string | null;
          maxRetries?: number | null;
        } = {};

        if (item.isEnabled !== undefined) {
          data.isEnabled = item.isEnabled;
        }
        if (item.apiKey !== undefined) {
          data.apiKey =
            item.apiKey === null || item.apiKey.trim() === ''
              ? null
              : item.apiKey.trim();
        }
        if (item.baseUrl !== undefined) {
          data.baseUrl =
            item.baseUrl === null || item.baseUrl.trim() === ''
              ? null
              : item.baseUrl.trim();
        }
        if (item.model !== undefined) {
          data.model =
            item.model === null || item.model.trim() === ''
              ? null
              : item.model.trim();
        }
        if (item.fallbackModel !== undefined) {
          data.fallbackModel =
            item.fallbackModel === null || item.fallbackModel.trim() === ''
              ? null
              : item.fallbackModel.trim();
        }
        if (item.maxRetries !== undefined) {
          data.maxRetries = item.maxRetries;
        }

        if (existing) {
          if (Object.keys(data).length > 0) {
            await tx.aiProviderConfig.update({
              where: { provider: item.provider },
              data,
            });
          }
        } else if (Object.keys(data).length > 0) {
          await tx.aiProviderConfig.create({
            data: {
              provider: item.provider,
              isEnabled: data.isEnabled ?? true,
              apiKey: data.apiKey ?? null,
              baseUrl: data.baseUrl ?? null,
              model: data.model ?? null,
              fallbackModel: data.fallbackModel ?? null,
              maxRetries: data.maxRetries ?? null,
            },
          });
        }
      }

      for (const item of dto.taskOverrides) {
        if (item.provider) {
          normalizeAIProviderType(item.provider);
        }

        const existing = await tx.aiTaskProviderOverride.findUnique({
          where: { task: item.task },
        });

        if (item.provider === null || item.provider === undefined) {
          if (existing) {
            await tx.aiTaskProviderOverride.delete({
              where: { task: item.task },
            });
          }
          continue;
        }

        if (existing) {
          await tx.aiTaskProviderOverride.update({
            where: { task: item.task },
            data: { provider: item.provider },
          });
        } else {
          await tx.aiTaskProviderOverride.create({
            data: {
              task: item.task,
              provider: item.provider,
            },
          });
        }
      }
    });

    await this.runtimeConfig.refresh();
    return this.getSettings();
  }

  async testConnection(
    providerInput?: AIProviderType,
  ): Promise<TestAiConnectionResponseDto> {
    const provider = normalizeAIProviderType(
      providerInput ?? this.runtimeConfig.getDefaultProvider(),
    );

    if (provider === AIProviderType.MOCK) {
      throw new BadRequestException('Cannot test mock provider');
    }

    if (!this.runtimeConfig.isProviderEnabled(provider)) {
      return {
        ok: false,
        provider,
        latencyMs: 0,
        error: `پرووایدر «${provider}» غیرفعال است`,
      };
    }

    const startedAt = Date.now();
    try {
      const result = await this.aiRouter.chatCompletion({
        provider,
        messages: [
          {
            role: 'user',
            content:
              'Reply with exactly one short word: OK. Do not add any other text.',
          },
        ],
        temperature: 0,
      });

      return {
        ok: true,
        provider,
        model: result.model,
        latencyMs: Date.now() - startedAt,
        contentPreview: result.content.slice(0, 120),
      };
    } catch (error) {
      const message =
        error instanceof AIProviderException
          ? error.message
          : error instanceof BadRequestException
            ? error.message
            : error instanceof Error
              ? error.message
              : 'خطای ناشناخته در ارتباط با پرووایدر';

      return {
        ok: false,
        provider,
        latencyMs: Date.now() - startedAt,
        error: message,
      };
    }
  }

  private buildProviderItem(
    provider: AIProviderType,
    stored?: {
      isEnabled: boolean;
      apiKey: string | null;
      baseUrl: string | null;
      model: string | null;
      fallbackModel: string | null;
      maxRetries: number | null;
    },
  ): AiProviderConfigItemDto {
    const envKeys = PROVIDER_ENV_KEYS[provider];
    const envApiKey = envKeys.apiKey
      ? this.configService.get<string>(envKeys.apiKey)
      : undefined;

    const dbApiKey = stored?.apiKey ?? null;
    const effectiveApiKey = dbApiKey?.trim() || envApiKey?.trim() || '';

    let apiKeySource: 'db' | 'env' | 'none' = 'none';
    if (dbApiKey?.trim()) {
      apiKeySource = 'db';
    } else if (envApiKey?.trim()) {
      apiKeySource = 'env';
    }

    return {
      provider,
      isEnabled: stored?.isEnabled ?? true,
      baseUrl: this.resolveDisplayString(stored?.baseUrl, envKeys.baseUrl),
      model: this.resolveDisplayString(stored?.model, envKeys.model),
      fallbackModel: this.resolveDisplayString(
        stored?.fallbackModel,
        envKeys.fallbackModel,
      ),
      maxRetries:
        stored?.maxRetries ??
        (envKeys.maxRetries
          ? this.configService.get<number>(envKeys.maxRetries) ?? null
          : null),
      apiKeyConfigured: Boolean(effectiveApiKey),
      apiKeyMasked: effectiveApiKey
        ? this.maskApiKey(effectiveApiKey)
        : null,
      apiKeySource,
    };
  }

  private resolveDisplayString(
    dbValue: string | null | undefined,
    envKey?: string,
  ): string | null {
    if (typeof dbValue === 'string' && dbValue.trim()) {
      return dbValue.trim();
    }
    if (envKey) {
      const envValue = this.configService.get<string>(envKey);
      if (typeof envValue === 'string' && envValue.trim()) {
        return envValue.trim();
      }
    }
    return null;
  }

  private maskApiKey(apiKey: string): string {
    if (apiKey.length <= 8) return '****';
    return `${apiKey.slice(0, 4)}...${apiKey.slice(-4)}`;
  }
}
