import {
  IsInt,
  IsNumber,
  IsOptional,
  IsIn,
  IsUUID,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateBalanceSheetEntryDto {
  @ApiProperty()
  @IsUUID()
  industryId!: string;

  @ApiProperty({ example: 1403 })
  @IsInt()
  @Min(1300)
  @Max(1500)
  year!: number;

  @ApiProperty() @IsNumber() @Min(0) cashAndEquivalent!: number;
  @ApiProperty() @IsNumber() @Min(0) operationalReceivables!: number;
  @ApiProperty() @IsNumber() @Min(0) inventory!: number;
  @ApiProperty() @IsNumber() @Min(0) prePayment!: number;
  @ApiProperty() @IsNumber() @Min(0) nonOperationalReceivables!: number;
  @ApiProperty() @IsNumber() @Min(0) investments!: number;
  @ApiProperty() @IsNumber() @Min(0) longTermInvestments!: number;
  @ApiProperty() @IsNumber() @Min(0) operationalPayables!: number;
  @ApiProperty() @IsNumber() @Min(0) preReceived!: number;
  @ApiProperty() @IsNumber() @Min(0) nonOperationalPayables!: number;
  @ApiProperty() @IsNumber() @Min(0) otherDebt!: number;
  @ApiProperty() @IsNumber() @Min(0) loan!: number;
  @ApiProperty() @IsNumber() @Min(0) shareholdersPayables!: number;
  @ApiProperty() @IsNumber() @Min(0) equity!: number;
}

export class UpdateBalanceSheetEntryDto {
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1300) @Max(1500) year?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) cashAndEquivalent?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) operationalReceivables?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) inventory?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) prePayment?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) nonOperationalReceivables?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) investments?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) longTermInvestments?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) operationalPayables?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) preReceived?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) nonOperationalPayables?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) otherDebt?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) loan?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) shareholdersPayables?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) equity?: number;
}

export class ListBalanceSheetQueryDto {
  @ApiPropertyOptional({ description: 'Filter by industry' })
  @IsOptional()
  @IsUUID()
  industryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number;

  @ApiPropertyOptional({
    enum: ['year', 'cashAndEquivalent', 'equity', 'loan', 'createdAt'],
  })
  @IsOptional()
  @IsIn(['year', 'cashAndEquivalent', 'equity', 'loan', 'createdAt'])
  sortBy?: 'year' | 'cashAndEquivalent' | 'equity' | 'loan' | 'createdAt';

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
