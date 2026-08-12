import {
  IsString,
  IsOptional,
  IsIn,
  MinLength,
  MaxLength,
  IsInt,
  Min,
  Max,
  IsDateString,
  IsNumber,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateFiscalYearDto {
  @ApiProperty({ example: 'سال 1405' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiProperty({ example: 1405 })
  @IsInt()
  @Min(1300)
  @Max(1500)
  shamsiYear!: number;

  @ApiProperty({ example: 2026 })
  @IsInt()
  @Min(1900)
  @Max(2200)
  gregorianYear!: number;

  @ApiProperty({
    example: '2026-03-20',
    description: 'Full Gregorian date (Excel DateCode)',
  })
  @IsDateString()
  gregorianDate!: string;

  @ApiPropertyOptional({
    example: 0.345,
    description: 'Excel Rates.RiskFreeRate (decimal fraction)',
  })
  @IsOptional()
  @IsNumber()
  riskFreeRate?: number | null;

  @ApiPropertyOptional({
    example: 0.5,
    description: 'Excel Rates.Inflation (decimal fraction)',
  })
  @IsOptional()
  @IsNumber()
  inflationRate?: number | null;
}

export class UpdateFiscalYearDto {
  @ApiPropertyOptional({ example: 'سال 1405' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ example: 1405 })
  @IsOptional()
  @IsInt()
  @Min(1300)
  @Max(1500)
  shamsiYear?: number;

  @ApiPropertyOptional({ example: 2026 })
  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2200)
  gregorianYear?: number;

  @ApiPropertyOptional({ example: '2026-03-20' })
  @IsOptional()
  @IsDateString()
  gregorianDate?: string;

  @ApiPropertyOptional({ example: 0.345 })
  @IsOptional()
  @IsNumber()
  riskFreeRate?: number | null;

  @ApiPropertyOptional({ example: 0.5 })
  @IsOptional()
  @IsNumber()
  inflationRate?: number | null;
}

export class ListFiscalYearsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by title (contains)' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: [
      'title',
      'shamsiYear',
      'gregorianYear',
      'gregorianDate',
      'riskFreeRate',
      'inflationRate',
      'createdAt',
    ],
  })
  @IsOptional()
  @IsIn([
    'title',
    'shamsiYear',
    'gregorianYear',
    'gregorianDate',
    'riskFreeRate',
    'inflationRate',
    'createdAt',
  ])
  sortBy?:
    | 'title'
    | 'shamsiYear'
    | 'gregorianYear'
    | 'gregorianDate'
    | 'riskFreeRate'
    | 'inflationRate'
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
