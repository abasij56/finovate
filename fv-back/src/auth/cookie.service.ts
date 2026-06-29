import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response, CookieOptions } from 'express';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from '../common/types';

@Injectable()
export class CookieService {
  constructor(private readonly config: ConfigService) {}

  private baseOptions(): CookieOptions {
    const secure = this.config.get<string>('COOKIE_SECURE') === 'true';
    const domain = this.config.get<string>('COOKIE_DOMAIN');

    return {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      ...(domain ? { domain } : {}),
    };
  }

  setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    const accessExpires = this.config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m');
    const refreshExpires = this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');

    res.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
      ...this.baseOptions(),
      maxAge: this.parseDurationMs(accessExpires),
    });

    res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
      ...this.baseOptions(),
      maxAge: this.parseDurationMs(refreshExpires),
    });
  }

  clearAuthCookies(res: Response): void {
    res.clearCookie(ACCESS_TOKEN_COOKIE, this.baseOptions());
    res.clearCookie(REFRESH_TOKEN_COOKIE, this.baseOptions());
  }

  private parseDurationMs(duration: string): number {
    const match = duration.match(/^(\d+)([smhd])$/);
    if (!match) return 15 * 60 * 1000;

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's':
        return value * 1000;
      case 'm':
        return value * 60 * 1000;
      case 'h':
        return value * 60 * 60 * 1000;
      case 'd':
        return value * 24 * 60 * 60 * 1000;
      default:
        return 15 * 60 * 1000;
    }
  }
}
