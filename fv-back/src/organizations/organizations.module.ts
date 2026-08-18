import { Module } from '@nestjs/common';
import { OrganizationContextService } from './organization-context.service';
import { OrganizationMembersService } from './organization-members.service';
import { OrganizationMembersController } from './organization-members.controller';

@Module({
  controllers: [OrganizationMembersController],
  providers: [OrganizationContextService, OrganizationMembersService],
  exports: [OrganizationContextService],
})
export class OrganizationsModule {}
