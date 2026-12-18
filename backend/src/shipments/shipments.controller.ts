import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import type { Types } from 'mongoose';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ParseMongoIdPipe } from '../common/pipes/parse-mongo-id.pipe.js';
import { AssignShipmentDto } from './dto/assign-shipment.dto.js';
import { CreateShipmentDto } from './dto/create-shipment.dto.js';
import { DeliverShipmentDto } from './dto/deliver-shipment.dto.js';
import { ListShipmentsQueryDto } from './dto/list-shipments-query.dto.js';
import { ShipmentsService } from './shipments.service.js';

@Controller('shipments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ShipmentsController {
  constructor(private readonly shipmentsService: ShipmentsService) {}

  @Get()
  list(
    @Query() query: ListShipmentsQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.shipmentsService.list(query.city, user);
  }

  @Post()
  @Roles('CUSTOMER', 'MANAGER')
  create(
    @Body() input: CreateShipmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.shipmentsService.create(input, user);
  }

  @Patch(':id/assign')
  @Roles('MANAGER')
  assign(
    @Param('id', ParseMongoIdPipe) id: Types.ObjectId,
    @Body() input: AssignShipmentDto,
  ) {
    return this.shipmentsService.assign(id, input.driverId);
  }

  @Patch(':id/deliver')
  @Roles('DRIVER', 'MANAGER')
  deliver(
    @Param('id', ParseMongoIdPipe) id: Types.ObjectId,
    @Body() input: DeliverShipmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.shipmentsService.deliver(id, input.otp, user);
  }
}
