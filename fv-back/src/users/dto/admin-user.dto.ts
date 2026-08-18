import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type, Transform } from 'class-transformer';
import { RoleName } from '@prisma/client';
import {
  IsStrongPassword,
  Match,
} from '../../common/validators/password.validator';

export class CreateAdminUserDto {
  @ApiProperty({ example: 'user@finovate.local' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'User@123456' })
  @IsString()
  @IsStrongPassword()
  password!: string;

  @ApiProperty({ example: 'User@123456' })
  @IsString()
  @Match('password', { message: 'confirmPassword must match password' })
  confirmPassword!: string;

  @ApiProperty({ example: 'علی رضایی' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  fullName!: string;

  @ApiProperty({ example: 'مدیر مالی' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title!: string;

  @ApiProperty({ example: 'مالی' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  department!: string;

  @ApiProperty({ enum: RoleName })
  @IsEnum(RoleName)
  role!: RoleName;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateAdminUserDto {
  @ApiPropertyOptional({ example: 'user@finovate.local' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'علی رضایی' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  fullName?: string;

  @ApiPropertyOptional({ example: 'مدیر مالی' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ example: 'مالی' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  department?: string;

  @ApiPropertyOptional({ enum: RoleName })
  @IsOptional()
  @IsEnum(RoleName)
  role?: RoleName;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 'User@123456' })
  @IsOptional()
  @IsString()
  @IsStrongPassword()
  password?: string;

  @ApiPropertyOptional({ example: 'User@123456' })
  @IsOptional()
  @IsString()
  @Match('password', { message: 'confirmPassword must match password' })
  confirmPassword?: string;
}

export class ListAdminUsersQueryDto {
  @ApiPropertyOptional({ description: 'Search in email / fullName / title / department' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: RoleName })
  @IsOptional()
  @IsEnum(RoleName)
  role?: RoleName;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') return undefined;
    if (value === true || value === 'true' || value === '1') return true;
    if (value === false || value === 'false' || value === '0') return false;
    return value;
  })
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    enum: ['fullName', 'email', 'createdAt', 'role'],
  })
  @IsOptional()
  @IsIn(['fullName', 'email', 'createdAt', 'role'])
  sortBy?: 'fullName' | 'email' | 'createdAt' | 'role';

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
