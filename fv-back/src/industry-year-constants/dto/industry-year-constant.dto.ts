import {
  IsString,
  IsOptional,
  IsIn,
  IsNumber,
  IsUUID,
  Min,
  IsInt,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateIndustryYearConstantDto {
  @ApiProperty()
  @IsUUID()
  industryId!: string;

  @ApiProperty()
  @IsUUID()
  fiscalYearId!: string;

  @ApiProperty({ example: 0.8 })
  @IsNumber()
  @Min(0)
  evSale!: number;

  @ApiProperty({ example: 9.1 })
  @IsNumber()
  @Min(0)
  evOpProfit!: number;

  @ApiProperty({ example: 45, description: 'Inflation rate in percent' })
  @IsNumber()
  @Min(0)
  @Max(100)
  inflationRate!: number;

  @ApiProperty({ example: 1.2 })
  @IsNumber()
  @Min(0)
  leveredBeta!: number;

  @ApiProperty({ example: 85, description: 'Industry D/E in percent' })
  @IsNumber()
  @Min(0)
  @Max(1000)
  industryDe!: number;

  @ApiProperty({ example: 22.5, description: 'Industry tax rate in percent' })
  @IsNumber()
  @Min(0)
  @Max(100)
  industryTaxRate!: number;

  @ApiProperty({ example: 43.9, description: 'Capital Gain % in percent' })
  @IsNumber()
  @Min(0)
  @Max(100)
  capitalGainPct!: number;

  @ApiProperty({ example: 30, description: 'Loan rate in percent for ROE' })
  @IsNumber()
  @Min(0)
  @Max(100)
  loanRate!: number;
}

export class UpdateIndustryYearConstantDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  industryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  fiscalYearId?: string;

  @ApiPropertyOptional({ example: 0.8 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  evSale?: number;

  @ApiPropertyOptional({ example: 9.1 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  evOpProfit?: number;

  @ApiPropertyOptional({ example: 45 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  inflationRate?: number;

  @ApiPropertyOptional({ example: 1.2 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  leveredBeta?: number;

  @ApiPropertyOptional({ example: 85 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1000)
  industryDe?: number;

  @ApiPropertyOptional({ example: 22.5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  industryTaxRate?: number;

  @ApiPropertyOptional({ example: 43.9 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  capitalGainPct?: number;

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  loanRate?: number;
}

export class ListIndustryYearConstantsQueryDto {
  @ApiPropertyOptional({ description: 'Search industry name or year title' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  industryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  fiscalYearId?: string;

  @ApiPropertyOptional({
    enum: [
      'industryName',
      'shamsiYear',
      'evSale',
      'evOpProfit',
      'inflationRate',
      'leveredBeta',
      'industryDe',
      'industryTaxRate',
      'capitalGainPct',
      'loanRate',
      'createdAt',
    ],
  })
  @IsOptional()
  @IsIn([
    'industryName',
    'shamsiYear',
    'evSale',
    'evOpProfit',
    'inflationRate',
    'leveredBeta',
    'industryDe',
    'industryTaxRate',
    'capitalGainPct',
    'loanRate',
    'createdAt',
  ])
  sortBy?:
    | 'industryName'
    | 'shamsiYear'
    | 'evSale'
    | 'evOpProfit'
    | 'inflationRate'
    | 'leveredBeta'
    | 'industryDe'
    | 'industryTaxRate'
    | 'capitalGainPct'
    | 'loanRate'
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

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
