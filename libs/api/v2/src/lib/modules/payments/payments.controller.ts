import { Controller, Get, Param, UseGuards } from '@nestjs/common';

import { ObjectIdParamsDto } from '@supremegaming/common/nest';

import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { Permission } from '../auth/enum/permissions.enum';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { PermissionsGuard } from '../auth/guards/permissions/permissions.guard';
import { GetPayPalOrderDetailsDto } from './payments.dtos';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly ps: PaymentsService) {}

  @Get()
  @RequirePermissions(Permission.PaymentsRead)
  @UseGuards(JwtGuard, PermissionsGuard)
  public getPayments() {
    return this.ps.getPayments();
  }

  @Get('status/:id')
  public getDisbursementStatus(@Param() params: GetPayPalOrderDetailsDto) {
    return this.ps.getOrderDetails(params.id);
  }

  @Get('donation-games')
  public getDonationGames() {
    return this.ps.getDonationGames();
  }

  @Get(':id')
  @RequirePermissions(Permission.PaymentsRead)
  @UseGuards(JwtGuard, PermissionsGuard)
  public getPaymentDetails(@Param() params: ObjectIdParamsDto) {
    return this.ps.getPaymentDetails(params.id);
  }
}
