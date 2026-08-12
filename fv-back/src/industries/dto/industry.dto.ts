import {
  IsString,
  IsOptional,
  IsIn,
  MinLength,
  MaxLength,
  IsInt,
  Min,
  Max,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateIndustryDto {
  @ApiProperty({ example: 'I-1', description: 'Excel IndCode for stable matching' })
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  @Matches(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, {
    message: 'indCode must be alphanumeric (e.g. I-1)',
  })
  indCode!: string;

  @ApiProperty({ example: 'فولاد' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name!: string;
}

export class UpdateIndustryDto {
  @ApiPropertyOptional({ example: 'I-1' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  @Matches(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, {
    message: 'indCode must be alphanumeric (e.g. I-1)',
  })
  indCode?: string;

  @ApiPropertyOptional({ example: 'فولاد' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name?: string;
}

export class ListIndustriesQueryDto {
  @ApiPropertyOptional({ description: 'Filter by name or indCode (contains)' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: ['name', 'indCode', 'createdAt'] })
  @IsOptional()
  @IsIn(['name', 'indCode', 'createdAt'])
  sortBy?: 'name' | 'indCode' | 'createdAt';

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
