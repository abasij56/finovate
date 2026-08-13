import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  AIProviderType,
  SUPPORTED_AI_PROVIDERS,
} from '../../ai/constants/ai-provider.type';
import {
  AITaskType,
  SUPPORTED_AI_TASKS,
} from '../../ai/constants/ai-task.type';

export class AiProviderConfigItemDto {
  @ApiProperty({ enum: SUPPORTED_AI_PROVIDERS })
  provider!: AIProviderType;

  @ApiProperty()
  isEnabled!: boolean;

  @ApiPropertyOptional()
  baseUrl?: string | null;

  @ApiPropertyOptional()
  model?: string | null;

  @ApiPropertyOptional()
  fallbackModel?: string | null;

  @ApiPropertyOptional()
  maxRetries?: number | null;

  @ApiProperty()
  apiKeyConfigured!: boolean;

  @ApiPropertyOptional()
  apiKeyMasked?: string | null;

  @ApiProperty({ enum: ['db', 'env', 'none'] })
  apiKeySource!: 'db' | 'env' | 'none';
}

export class AiTaskOverrideItemDto {
  @ApiProperty({ enum: SUPPORTED_AI_TASKS })
  task!: AITaskType;

  @ApiPropertyOptional({ enum: SUPPORTED_AI_PROVIDERS, nullable: true })
  provider!: AIProviderType | null;
}

export class AiSettingsResponseDto {
  @ApiProperty({ enum: SUPPORTED_AI_PROVIDERS })
  defaultProvider!: AIProviderType;

  @ApiProperty({ type: [AiProviderConfigItemDto] })
  providers!: AiProviderConfigItemDto[];

  @ApiProperty({ type: [AiTaskOverrideItemDto] })
  taskOverrides!: AiTaskOverrideItemDto[];

  @ApiProperty({ enum: SUPPORTED_AI_PROVIDERS })
  supportedProviders!: AIProviderType[];

  @ApiProperty({ enum: SUPPORTED_AI_TASKS })
  supportedTasks!: AITaskType[];
}

export class UpdateAiProviderConfigDto {
  @ApiProperty({ enum: SUPPORTED_AI_PROVIDERS })
  @IsIn(SUPPORTED_AI_PROVIDERS)
  provider!: AIProviderType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  apiKey?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  baseUrl?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  model?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString()
  fallbackModel?: string | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxRetries?: number | null;
}

export class UpdateAiTaskOverrideDto {
  @ApiProperty({ enum: SUPPORTED_AI_TASKS })
  @IsIn(SUPPORTED_AI_TASKS)
  task!: AITaskType;

  @ApiPropertyOptional({ enum: SUPPORTED_AI_PROVIDERS, nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsIn(SUPPORTED_AI_PROVIDERS)
  provider?: AIProviderType | null;
}

export class UpdateAiSettingsDto {
  @ApiProperty({ enum: SUPPORTED_AI_PROVIDERS })
  @IsIn(SUPPORTED_AI_PROVIDERS)
  defaultProvider!: AIProviderType;

  @ApiProperty({ type: [UpdateAiProviderConfigDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateAiProviderConfigDto)
  providers!: UpdateAiProviderConfigDto[];

  @ApiProperty({ type: [UpdateAiTaskOverrideDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateAiTaskOverrideDto)
  taskOverrides!: UpdateAiTaskOverrideDto[];
}

export class TestAiConnectionDto {
  @ApiPropertyOptional({
    enum: SUPPORTED_AI_PROVIDERS,
    description: 'If omitted, uses current default provider',
  })
  @IsOptional()
  @IsIn(SUPPORTED_AI_PROVIDERS)
  provider?: AIProviderType;
}

export class TestAiConnectionResponseDto {
  @ApiProperty()
  ok!: boolean;

  @ApiProperty({ enum: SUPPORTED_AI_PROVIDERS })
  provider!: AIProviderType;

  @ApiPropertyOptional()
  model?: string;

  @ApiProperty()
  latencyMs!: number;

  @ApiPropertyOptional()
  contentPreview?: string;

  @ApiPropertyOptional()
  error?: string;
}
