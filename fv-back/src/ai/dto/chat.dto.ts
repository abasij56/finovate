import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AIProviderType } from '../constants/ai-provider.type';
import { AITaskType } from '../constants/ai-task.type';

export class ChatDto {
  @ApiProperty({ example: 'تحلیل SWOT برای شرکت تولیدی' })
  @IsString()
  prompt!: string;

  @ApiPropertyOptional({ example: 'gpt-4o' })
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional({ example: 'You are a financial analyst.' })
  @IsOptional()
  @IsString()
  context?: string;

  @ApiPropertyOptional({ example: 0.7 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  temperature?: number;

  @ApiPropertyOptional({ enum: AITaskType })
  @IsOptional()
  @IsEnum(AITaskType)
  task?: AITaskType;

  @ApiPropertyOptional({ enum: AIProviderType })
  @IsOptional()
  @IsEnum(AIProviderType)
  provider?: AIProviderType;
}
