import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiCookieAuth, ApiOperation } from '@nestjs/swagger';
import { OrgPermission, RoleName } from '@prisma/client';
import { AiService } from './ai.service';
import { ChatDto } from './dto/chat.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types';
import { OrganizationContextService } from '../organizations/organization-context.service';

@ApiTags('ai')
@ApiCookieAuth('finovate_access_token')
@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly orgContext: OrganizationContextService,
  ) {}

  @Post('chat')
  @ApiOperation({ summary: 'Chat with AI provider (proxied securely)' })
  async chat(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChatDto,
  ) {
    if (user.role === RoleName.CORPORATE) {
      const org = await this.orgContext.requireForUser(user.id);
      await this.orgContext.assertPermission(org, OrgPermission.AI_USE);
    }
    return this.aiService.chat(dto);
  }
}
