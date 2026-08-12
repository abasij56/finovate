import {
  IsString,
  IsOptional,
  IsIn,
  IsUUID,
  IsInt,
  Min,
  Max,
  IsNumber,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateFirmEquityValueDto {
  @ApiProperty({ description: 'Firm UUID' })
  @IsUUID()
  firmId!: string;

  @ApiProperty({ description: 'Fiscal year UUID' })
  @IsUUID()
  fiscalYearId!: string;

  @ApiProperty({ example: 69644336862093.06 })
  @IsNumber()
  equityValue!: number;
}

export class UpdateFirmEquityValueDto {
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
  @IsNumber()
  equityValue?: number;
}

export class ListFirmEquityValueQueryDto {
  @ApiPropertyOptional({ description: 'Filter by firm code/symbol/name' })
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

  @ApiPropertyOptional({
    enum: ['equityValue', 'createdAt'],
  })
  @IsOptional()
  @IsIn(['equityValue', 'createdAt'])
  sortBy?: 'equityValue' | 'createdAt';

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
