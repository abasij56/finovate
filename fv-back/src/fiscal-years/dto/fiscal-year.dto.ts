import {
  IsString,
  IsOptional,
  IsIn,
  MinLength,
  MaxLength,
  IsInt,
  Min,
  Max,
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
}

export class ListFiscalYearsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by title (contains)' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: ['title', 'shamsiYear', 'gregorianYear', 'createdAt'],
  })
  @IsOptional()
  @IsIn(['title', 'shamsiYear', 'gregorianYear', 'createdAt'])
  sortBy?: 'title' | 'shamsiYear' | 'gregorianYear' | 'createdAt';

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
