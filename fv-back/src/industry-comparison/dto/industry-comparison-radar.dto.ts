import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional } from 'class-validator';
import { AggregationMethod } from '../industry-comparison.calculator';

export class IndustryComparisonRadarQueryDto {
  @Type(() => Number)
  @IsInt()
  year!: number;

  @IsOptional()
  @IsIn(['median', 'mean', 'weightedMean'])
  aggregation?: AggregationMethod;
}
