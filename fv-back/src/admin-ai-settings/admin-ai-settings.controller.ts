import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RoleName } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AdminAiSettingsService } from './admin-ai-settings.service';
import {
  AiSettingsResponseDto,
  TestAiConnectionDto,
  TestAiConnectionResponseDto,
  UpdateAiSettingsDto,
} from './dto/ai-settings.dto';

@ApiTags('admin-ai-settings')
@ApiCookieAuth('finovate_access_token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
@Controller('admin/ai-settings')
export class AdminAiSettingsController {
  constructor(private readonly adminAiSettingsService: AdminAiSettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get AI provider settings (admin)' })
  @ApiResponse({ status: 200, type: AiSettingsResponseDto })
  getSettings() {
    return this.adminAiSettingsService.getSettings();
  }

  @Put()
  @ApiOperation({ summary: 'Update AI provider settings (admin)' })
  @ApiResponse({ status: 200, type: AiSettingsResponseDto })
  updateSettings(@Body() dto: UpdateAiSettingsDto) {
    return this.adminAiSettingsService.updateSettings(dto);
  }

  @Post('test-connection')
  @ApiOperation({
    summary: 'Test connectivity for a provider (or current default)',
  })
  @ApiResponse({ status: 200, type: TestAiConnectionResponseDto })
  testConnection(@Body() dto: TestAiConnectionDto) {
    return this.adminAiSettingsService.testConnection(dto.provider);
  }
}
