import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SetActiveIndustryDto {
  @ApiProperty()
  @IsUUID()
  industryId!: string;
}
