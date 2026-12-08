import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';

import { type Response } from 'express';
import {
  ApiPath,
  type ForecastCategory,
  type LeadStatus,
  type QuoteLineItemInput,
  type QuoteStatus,
} from 'twenty-shared/types';

import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { RestApiExceptionFilter } from 'src/engine/api/rest/rest-api-exception.filter';
import { VigilantSalesService } from 'src/engine/core-modules/vigilant/services/vigilant-sales.service';

@Controller(`${ApiPath.Rest}/vigilant`)
@UseGuards(JwtAuthGuard, NoPermissionGuard)
@UseFilters(RestApiExceptionFilter, AuthRestApiExceptionFilter)
export class VigilantSalesController {
  constructor(private readonly salesService: VigilantSalesService) {}

  @Get('leads')
  listLeads(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.salesService.listLeads(workspace.id);
  }

  @Post('leads')
  createLead(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      firstName: string;
      lastName: string;
      email?: string | null;
      phone?: string | null;
      companyName?: string | null;
      title?: string | null;
      source?: string | null;
      currencyCode?: string;
      estimatedValue?: number;
      notes?: string | null;
    },
  ) {
    return this.salesService.createLead(workspace.id, body);
  }

  @Patch('leads/:id/status')
  updateLeadStatus(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') id: string,
    @Body() body: { status: LeadStatus },
  ) {
    return this.salesService.updateLeadStatus(workspace.id, id, body.status);
  }

  @Post('leads/:id/convert')
  convertLead(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') id: string,
    @Body()
    body: {
      createOpportunity?: boolean;
      opportunityName?: string;
      opportunityStage?: string;
    },
  ) {
    return this.salesService.convertLead(workspace.id, id, body ?? {});
  }

  @Get('products')
  listProducts(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.salesService.listProducts(workspace.id);
  }

  @Post('products')
  createProduct(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      name: string;
      sku: string;
      category?: string | null;
      description?: string | null;
      defaultUnitPrice: number;
      currencyCode?: string;
    },
  ) {
    return this.salesService.createProduct(workspace.id, body);
  }

  @Get('price-books')
  listPriceBooks(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.salesService.listPriceBooks(workspace.id);
  }

  @Post('price-books')
  createPriceBook(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      name: string;
      description?: string | null;
      currencyCode?: string;
      isStandard?: boolean;
    },
  ) {
    return this.salesService.createPriceBook(workspace.id, body);
  }

  @Get('price-books/:id/entries')
  listPriceBookEntries(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') priceBookId: string,
  ) {
    return this.salesService.listPriceBookEntries(workspace.id, priceBookId);
  }

  @Post('price-books/:id/entries')
  upsertPriceBookEntry(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') priceBookId: string,
    @Body()
    body: {
      productId: string;
      unitPrice: number;
      currencyCode?: string;
      useStandardPrice?: boolean;
    },
  ) {
    return this.salesService.upsertPriceBookEntry(workspace.id, {
      ...body,
      priceBookId,
    });
  }

  @Get('quotes')
  listQuotes(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.salesService.listQuotes(workspace.id);
  }

  @Post('quotes')
  createQuote(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      name: string;
      opportunityId?: string | null;
      companyId?: string | null;
      contactId?: string | null;
      priceBookId?: string | null;
      currencyCode?: string;
      discountPercent?: number;
      taxRatePercent?: number;
      validUntil?: string | null;
      terms?: string | null;
      lineItems: QuoteLineItemInput[];
    },
  ) {
    return this.salesService.createQuote(workspace.id, body);
  }

  @Patch('quotes/:id/status')
  updateQuoteStatus(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') quoteId: string,
    @Body() body: { status: QuoteStatus },
  ) {
    return this.salesService.updateQuoteStatus(
      workspace.id,
      quoteId,
      body.status,
    );
  }

  @Get('quotes/:id/pdf')
  async downloadQuotePdf(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') quoteId: string,
    @Res() response: Response,
  ) {
    const { quoteNumber, buffer } = await this.salesService.exportQuotePdf(
      workspace.id,
      quoteId,
      workspace.displayName ?? 'Vigilant Workspace',
    );

    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="Vigilant-Quote-${quoteNumber}.pdf"`,
    );
    response.send(buffer);
  }

  @Get('forecasts')
  getForecastSummary(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Query('period') period?: string,
  ) {
    return this.salesService.getForecastSummary(
      workspace.id,
      period || '2026-Q4',
    );
  }

  @Post('forecasts/quotas')
  upsertForecastQuota(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      period: string;
      ownerMemberId: string;
      ownerName: string;
      quotaAmount: number;
      currencyCode?: string;
    },
  ) {
    return this.salesService.upsertForecastQuota(workspace.id, body);
  }

  @Post('forecasts/overrides')
  upsertForecastOverride(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      period: string;
      ownerMemberId: string;
      category: ForecastCategory;
      adjustedAmount: number;
      note?: string | null;
    },
  ) {
    return this.salesService.upsertForecastOverride(workspace.id, body);
  }
}
