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
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateFirmDto {
  @ApiProperty({ example: 'Sim-1', description: 'Excel FrimCode' })
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  @Matches(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, {
    message: 'firmCode must be alphanumeric (e.g. Sim-1)',
  })
  firmCode!: string;

  @ApiProperty({ example: 'ساروج' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  symbol!: string;

  @ApiProperty({ example: 'بین المللی ساروج بوشهر' })
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  name!: string;

  @ApiProperty({ description: 'Industry UUID' })
  @IsUUID()
  industryId!: string;
}

export class UpdateFirmDto {
  @ApiPropertyOptional({ example: 'Sim-1' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  @Matches(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, {
    message: 'firmCode must be alphanumeric (e.g. Sim-1)',
  })
  firmCode?: string;

  @ApiPropertyOptional({ example: 'ساروج' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  symbol?: string;

  @ApiPropertyOptional({ example: 'بین المللی ساروج بوشهر' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  name?: string;

  @ApiPropertyOptional({ description: 'Industry UUID' })
  @IsOptional()
  @IsUUID()
  industryId?: string;
}

export class ListFirmsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by name, symbol, or firmCode' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter by industry UUID' })
  @IsOptional()
  @IsUUID()
  industryId?: string;

  @ApiPropertyOptional({
    enum: ['name', 'symbol', 'firmCode', 'createdAt'],
  })
  @IsOptional()
  @IsIn(['name', 'symbol', 'firmCode', 'createdAt'])
  sortBy?: 'name' | 'symbol' | 'firmCode' | 'createdAt';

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
  @Max(200)
  limit?: number;
}
