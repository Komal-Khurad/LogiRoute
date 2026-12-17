import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DriversModule } from './drivers/drivers.module.js';
import { RoutesModule } from './routes/routes.module.js';
import { AnalyticsModule } from './analytics/analytics.module.js';

@Module({
  imports: [DriversModule, RoutesModule, AnalyticsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
