import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentAccount } from '../auth/current-account.decorator';
import { PublicAccount } from '../auth/account.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import {
  ListAccountsDto,
  ListHallOwnerApplicationsDto,
  ReviewHallOwnerApplicationDto,
  UpdateAccountDto,
} from './admin.dto';
import { AdministrationService } from './administration.service';

@Controller('site')
@UseGuards(AuthGuard, RolesGuard)
@Roles('SITE_OWNER')
export class SiteOwnerController {
  constructor(private readonly administration: AdministrationService) {}

  @Get('applications')
  listApplications(@Query() filters: ListHallOwnerApplicationsDto) {
    return this.administration.listHallOwnerApplications(filters);
  }

  @Patch('applications/:id')
  reviewApplication(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: ReviewHallOwnerApplicationDto,
  ) {
    return this.administration.reviewHallOwnerApplication(id, input);
  }

  @Get('accounts')
  listAccounts(@Query() filters: ListAccountsDto) {
    return this.administration.listAccounts(filters);
  }

  @Patch('accounts/:id')
  updateAccount(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAccount() siteOwner: PublicAccount,
    @Body() input: UpdateAccountDto,
  ) {
    return this.administration.updateAccount(id, siteOwner.id, input);
  }
}
