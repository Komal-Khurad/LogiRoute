import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import type { Types } from 'mongoose';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ParseMongoIdPipe } from '../common/pipes/parse-mongo-id.pipe.js';
import { EligibleDriversQueryDto } from './dto/eligible-drivers-query.dto.js';
import { ListDriversQueryDto } from './dto/list-drivers-query.dto.js';
import { UpdateDriverLocationDto } from './dto/update-driver-location.dto.js';
import { DriversService } from './drivers.service.js';

@Controller('drivers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Get('eligible')
  eligible(@Query() query: EligibleDriversQueryDto) {
    return this.driversService.eligible(query.city, query.lng, query.lat);
  }

  @Get()
  list(@Query() query: ListDriversQueryDto) {
    return this.driversService.list(query.city);
  }

  @Patch(':id/location')
  @Roles('DRIVER', 'MANAGER')
  updateLocation(
    @Param('id', ParseMongoIdPipe) id: Types.ObjectId,
    @Body() input: UpdateDriverLocationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.driversService.updateLocation(id, input.lng, input.lat, user);
  }
}
