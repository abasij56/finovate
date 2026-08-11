import {
  IsInt,
  IsNumber,
  IsOptional,
  IsIn,
  IsUUID,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreatePnlEntryDto {
  @ApiProperty()
  @IsUUID()
  industryId!: string;

  @ApiProperty({ example: 1403 })
  @IsInt()
  @Min(1300)
  @Max(1500)
  year!: number;

  @ApiProperty({ example: 4520000 })
  @IsNumber()
  @Min(0)
  revenue!: number;

  @ApiProperty({ example: 2850000 })
  @IsNumber()
  @Min(0)
  cogs!: number;

  @ApiProperty({ example: 1250000 })
  @IsNumber()
  opProfit!: number;

  @ApiProperty({ example: 25 })
  @IsNumber()
  @Min(0)
  @Max(100)
  taxRate!: number;
}

export class UpdatePnlEntryDto {
  @ApiPropertyOptional({ example: 1403 })
  @IsOptional()
  @IsInt()
  @Min(1300)
  @Max(1500)
  year?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  revenue?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  cogs?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  opProfit?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  taxRate?: number;
}

export class ListPnlQueryDto {
  @ApiPropertyOptional({ description: 'Filter by industry' })
  @IsOptional()
  @IsUUID()
  industryId?: string;

  @ApiPropertyOptional({ description: 'Filter by year' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number;

  @ApiPropertyOptional({ enum: ['year', 'revenue', 'opProfit', 'createdAt'] })
  @IsOptional()
  @IsIn(['year', 'revenue', 'opProfit', 'createdAt'])
  sortBy?: 'year' | 'revenue' | 'opProfit' | 'createdAt';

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

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
