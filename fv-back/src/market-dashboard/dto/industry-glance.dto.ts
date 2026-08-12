import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsOptional,
  IsUUID,
} from 'class-validator';

function toUuidArray(value: unknown): string[] | undefined {
  if (value == null || value === '') return undefined;
  const raw = Array.isArray(value) ? value : String(value).split(',');
  const ids = raw.map((v) => String(v).trim()).filter(Boolean);
  return ids.length ? ids : undefined;
}

/** All filters optional — empty means «all». */
export class MarketDashboardFilterQueryDto {
  @ApiPropertyOptional({
    description: 'Fiscal year ids (empty = all years)',
    type: [String],
    isArray: true,
  })
  @IsOptional()
  @Transform(({ value }) => toUuidArray(value))
  @IsArray()
  @IsUUID(undefined, { each: true })
  fiscalYearIds?: string[];

  @ApiPropertyOptional({
    description: 'Industry ids (empty = all industries)',
    type: [String],
    isArray: true,
  })
  @IsOptional()
  @Transform(({ value }) => toUuidArray(value))
  @IsArray()
  @IsUUID(undefined, { each: true })
  industryIds?: string[];

  @ApiPropertyOptional({
    description: 'Firm ids (empty = all firms in scope)',
    type: [String],
    isArray: true,
  })
  @IsOptional()
  @Transform(({ value }) => toUuidArray(value))
  @IsArray()
  @IsUUID(undefined, { each: true })
  firmIds?: string[];
}

export class IndustryGlanceQueryDto {
  @ApiProperty({
    description: 'One or more fiscal year ids',
    type: [String],
    isArray: true,
  })
  @Transform(({ value }) => toUuidArray(value))
  @IsArray()
  @ArrayNotEmpty()
  @IsUUID(undefined, { each: true })
  fiscalYearIds!: string[];

  @ApiPropertyOptional({
    description: 'Filter by one or more industries',
    type: [String],
    isArray: true,
  })
  @IsOptional()
  @Transform(({ value }) => toUuidArray(value))
  @IsArray()
  @IsUUID(undefined, { each: true })
  industryIds?: string[];

  @ApiPropertyOptional({
    description: 'Filter by one or more firms',
    type: [String],
    isArray: true,
  })
  @IsOptional()
  @Transform(({ value }) => toUuidArray(value))
  @IsArray()
  @IsUUID(undefined, { each: true })
  firmIds?: string[];
}

export class IndustryGlanceKpisDto {
  @ApiProperty() marketCap!: number | null;
  @ApiProperty() bookEquity!: number | null;
  @ApiProperty() investedCapitalMarket!: number | null;
  @ApiProperty() investedCapitalBook!: number | null;
  @ApiProperty() sale!: number | null;
  @ApiProperty() opProfit!: number | null;
  @ApiProperty() netIncome!: number | null;
  @ApiProperty() loan!: number | null;
  @ApiProperty() debtToEquity!: number | null;
  @ApiProperty() priceToBook!: number | null;
  @ApiProperty() opValueToSale!: number | null;
  @ApiProperty() opValueToOpProfit!: number | null;
}

export class IndustryGlanceResponseDto {
  @ApiProperty({ type: [String] }) fiscalYearIds!: string[];
  @ApiProperty({ type: [String] }) industryIds!: string[];
  @ApiProperty({ type: [String] }) firmIds!: string[];
  @ApiProperty() firmCount!: number;
  @ApiProperty() yearCount!: number;
  @ApiProperty({ type: IndustryGlanceKpisDto })
  kpis!: IndustryGlanceKpisDto;
}
