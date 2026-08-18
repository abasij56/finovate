import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ArrayMinSize,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrgPermission } from '@prisma/client';
import {
  IsStrongPassword,
  Match,
} from '../../common/validators/password.validator';
import { ASSIGNABLE_ORG_PERMISSIONS } from '../org-permissions';

export class CreateOrgMemberDto {
  @ApiProperty({ example: 'member@company.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Member@123456' })
  @IsString()
  @IsStrongPassword()
  password!: string;

  @ApiProperty({ example: 'Member@123456' })
  @IsString()
  @Match('password', { message: 'confirmPassword must match password' })
  confirmPassword!: string;

  @ApiProperty({ example: 'سارا احمدی' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  fullName!: string;

  @ApiProperty({ example: 'کارشناس مالی' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title!: string;

  @ApiProperty({ example: 'مالی' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  department!: string;

  @ApiProperty({
    type: [String],
    description: 'Industry IDs the member may access (must belong to the org)',
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  industryIds!: string[];

  @ApiProperty({
    enum: ASSIGNABLE_ORG_PERMISSIONS,
    isArray: true,
    description: 'Assignable member permissions (not MEMBERS_MANAGE)',
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(OrgPermission, { each: true })
  permissions!: OrgPermission[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateOrgMemberDto {
  @ApiPropertyOptional({ example: 'سارا احمدی' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  fullName?: string;

  @ApiPropertyOptional({ example: 'کارشناس مالی' })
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

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  industryIds?: string[];

  @ApiPropertyOptional({
    enum: ASSIGNABLE_ORG_PERMISSIONS,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(OrgPermission, { each: true })
  permissions?: OrgPermission[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 'Member@123456' })
  @IsOptional()
  @IsString()
  @IsStrongPassword()
  password?: string;

  @ApiPropertyOptional({ example: 'Member@123456' })
  @IsOptional()
  @IsString()
  @Match('password', { message: 'confirmPassword must match password' })
  confirmPassword?: string;
}
