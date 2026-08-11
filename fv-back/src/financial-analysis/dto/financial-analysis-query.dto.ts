import {
  IsArray,
  ArrayMinSize,
  IsInt,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type, Transform } from 'class-transformer';

function parseYearList(value: unknown): number[] {
  if (Array.isArray(value)) {
    return value.map((v) => Number(v)).filter((n) => !Number.isNaN(n));
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n));
  }
  return [];
}

export class FinancialAnalysisQueryDto {
  @ApiProperty({
    description: 'Years for averages (comma-separated or repeated)',
    example: '1403,1404',
  })
  @Transform(({ value }) => parseYearList(value))
  @IsArray()
  @ArrayMinSize(1)
  @IsInt({ each: true })
  selectedYears!: number[];

  @ApiProperty({ example: 1404 })
  @Type(() => Number)
  @IsInt()
  referenceYear!: number;
}
