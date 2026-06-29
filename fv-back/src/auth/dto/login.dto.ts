import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { RoleName } from '@prisma/client';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'corporate@finovate.local' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Corporate@123456' })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiPropertyOptional({ enum: [RoleName.CORPORATE, RoleName.INDIVIDUAL] })
  @IsOptional()
  @IsEnum(RoleName)
  accountType?: RoleName;
}
