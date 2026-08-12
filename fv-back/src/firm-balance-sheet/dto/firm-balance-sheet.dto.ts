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

export class CreateFirmBalanceSheetDto {
  @ApiProperty({ description: 'Firm UUID' })
  @IsUUID()
  firmId!: string;

  @ApiProperty({ description: 'Fiscal year UUID' })
  @IsUUID()
  fiscalYearId!: string;

  @ApiProperty({ example: 'موجودی نقد' })
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  accountTitle!: string;

  @ApiProperty({ example: 'دارایی' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  layer1!: string;

  @ApiProperty({ example: 'دارایی جاری' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  layer2!: string;

  @ApiProperty({ example: 'وجوه نقد' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  layer3!: string;

  @ApiProperty({ example: 510570 })
  @IsNumber()
  value!: number;
}

export class UpdateFirmBalanceSheetDto {
  @ApiPropertyOptional({ description: 'Firm UUID' })
  @IsOptional()
  @IsUUID()
  firmId?: string;

  @ApiPropertyOptional({ description: 'Fiscal year UUID' })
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
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  layer3?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  value?: number;
}

export class ListFirmBalanceSheetQueryDto {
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

  @ApiPropertyOptional({ description: 'Exact match on لایه 3' })
  @IsOptional()
  @IsString()
  layer3?: string;

  @ApiPropertyOptional({
    enum: [
      'accountTitle',
      'layer1',
      'layer2',
      'layer3',
      'value',
      'createdAt',
    ],
  })
  @IsOptional()
  @IsIn([
    'accountTitle',
    'layer1',
    'layer2',
    'layer3',
    'value',
    'createdAt',
  ])
  sortBy?:
    | 'accountTitle'
    | 'layer1'
    | 'layer2'
    | 'layer3'
    | 'value'
    | 'createdAt';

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
