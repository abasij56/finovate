import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AiModule } from './ai/ai.module';
import { HealthModule } from './health/health.module';
import { PnlModule } from './pnl/pnl.module';
import { BalanceSheetModule } from './balance-sheet/balance-sheet.module';
import { IndustriesModule } from './industries/industries.module';
import { FiscalYearsModule } from './fiscal-years/fiscal-years.module';
import { IndustryYearConstantsModule } from './industry-year-constants/industry-year-constants.module';
import { FinancialAnalysisModule } from './financial-analysis/financial-analysis.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60000,
        limit: 100,
      },
    ]),
    DatabaseModule,
    AuthModule,
    UsersModule,
    AiModule,
    HealthModule,
    PnlModule,
    BalanceSheetModule,
    IndustriesModule,
    FiscalYearsModule,
    IndustryYearConstantsModule,
    FinancialAnalysisModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
