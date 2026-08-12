import {
  IsString,
  IsOptional,
  IsIn,
  IsUUID,
  MinLength,
  MaxLength,
  IsInt,
  Min,
  Max,
  IsNumber,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateFirmPnlDto {
  @ApiProperty({ description: 'Firm UUID' })
  @IsUUID()
  firmId!: string;

  @ApiProperty({ description: 'Fiscal year UUID' })
  @IsUUID()
  fiscalYearId!: string;

  @ApiProperty({ example: 'فروش' })
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  accountTitle!: string;

  @ApiProperty({ example: 'درآمد' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  layer1!: string;

  @ApiProperty({ example: 'درآمد عملیاتی' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  layer2!: string;

  @ApiProperty({ example: 5860063 })
  @IsNumber()
  value!: number;
}

export class UpdateFirmPnlDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  firmId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  fiscalYearId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  accountTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  layer1?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  layer2?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  value?: number;
}

export class ListFirmPnlQueryDto {
  @ApiPropertyOptional({ description: 'Filter by account title only (contains)' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  firmId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  fiscalYearId?: string;

  @ApiPropertyOptional({ description: 'Exact match on لایه 1' })
  @IsOptional()
  @IsString()
  layer1?: string;

  @ApiPropertyOptional({ description: 'Exact match on لایه 2' })
  @IsOptional()
  @IsString()
  layer2?: string;

  @ApiPropertyOptional({
    enum: ['accountTitle', 'layer1', 'layer2', 'value', 'createdAt'],
  })
  @IsOptional()
  @IsIn(['accountTitle', 'layer1', 'layer2', 'value', 'createdAt'])
  sortBy?: 'accountTitle' | 'layer1' | 'layer2' | 'value' | 'createdAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'] })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 25 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}
