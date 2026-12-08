import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  type ForecastCategory,
  type ForecastOwnerSummary,
  type LeadRecord,
  type LeadStatus,
  type PriceBookEntryRecord,
  type PriceBookRecord,
  type ProductRecord,
  type QuoteLineItemInput,
  type QuoteRecord,
  type QuoteStatus,
} from 'twenty-shared/types';
import {
  computeQuoteTotals,
  isDefined,
  scoreLeadRecord,
} from 'twenty-shared/utils';
import { In, Repository } from 'typeorm';

import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import {
  VigilantForecastOverrideEntity,
  VigilantForecastQuotaEntity,
  VigilantLeadEntity,
  VigilantPriceBookEntity,
  VigilantPriceBookEntryEntity,
  VigilantProductEntity,
  VigilantQuoteEntity,
  VigilantQuoteLineItemEntity,
} from 'src/engine/core-modules/vigilant/entities/vigilant-sales.entities';
import { renderQuoteToPdfBuffer } from 'src/engine/core-modules/vigilant/pdf/render-quote-to-pdf.util';

@Injectable()
export class VigilantSalesService {
  constructor(
    @InjectRepository(VigilantLeadEntity)
    private readonly leadRepository: Repository<VigilantLeadEntity>,
    @InjectRepository(VigilantProductEntity)
    private readonly productRepository: Repository<VigilantProductEntity>,
    @InjectRepository(VigilantPriceBookEntity)
    private readonly priceBookRepository: Repository<VigilantPriceBookEntity>,
    @InjectRepository(VigilantPriceBookEntryEntity)
    private readonly priceBookEntryRepository: Repository<VigilantPriceBookEntryEntity>,
    @InjectRepository(VigilantQuoteEntity)
    private readonly quoteRepository: Repository<VigilantQuoteEntity>,
    @InjectRepository(VigilantQuoteLineItemEntity)
    private readonly quoteLineItemRepository: Repository<VigilantQuoteLineItemEntity>,
    @InjectRepository(VigilantForecastQuotaEntity)
    private readonly forecastQuotaRepository: Repository<VigilantForecastQuotaEntity>,
    @InjectRepository(VigilantForecastOverrideEntity)
    private readonly forecastOverrideRepository: Repository<VigilantForecastOverrideEntity>,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
  ) {}

  async listLeads(workspaceId: string): Promise<LeadRecord[]> {
    const leads = await this.leadRepository.find({
      where: { workspaceId },
      order: { createdAt: 'DESC' },
    });

    return leads.map(this.toLeadRecord);
  }

  async createLead(
    workspaceId: string,
    input: {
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
      ownerMemberId?: string | null;
    },
  ): Promise<LeadRecord> {
    const scored = scoreLeadRecord(input);
    const entity = this.leadRepository.create({
      workspaceId,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      email: input.email ?? null,
      phone: input.phone ?? null,
      companyName: input.companyName ?? null,
      title: input.title ?? null,
      source: input.source ?? null,
      status: 'NEW',
      rating: scored.rating,
      score: scored.score,
      currencyCode: input.currencyCode ?? 'USD',
      estimatedValue: Number(input.estimatedValue ?? 0),
      notes: input.notes ?? null,
      ownerMemberId: input.ownerMemberId ?? null,
    });

    const saved = await this.leadRepository.save(entity);

    return this.toLeadRecord(saved);
  }

  async updateLeadStatus(
    workspaceId: string,
    leadId: string,
    status: LeadStatus,
  ): Promise<LeadRecord> {
    const lead = await this.leadRepository.findOne({
      where: { id: leadId, workspaceId },
    });

    if (!isDefined(lead)) {
      throw new NotFoundException(`Lead ${leadId} not found`);
    }

    lead.status = status;

    const saved = await this.leadRepository.save(lead);

    return this.toLeadRecord(saved);
  }

  async convertLead(
    workspaceId: string,
    leadId: string,
    options: {
      createOpportunity?: boolean;
      opportunityName?: string;
      opportunityStage?: string;
    },
  ): Promise<LeadRecord> {
    const lead = await this.leadRepository.findOne({
      where: { id: leadId, workspaceId },
    });

    if (!isDefined(lead)) {
      throw new NotFoundException(`Lead ${leadId} not found`);
    }

    if (lead.status === 'CONVERTED') {
      return this.toLeadRecord(lead);
    }

    const authContext = buildSystemAuthContext(workspaceId);
    const createdIds =
      await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
        async () => {
          const companyRepo = this.workspaceOrmManager.getRepository(
            'company',
            { shouldSkipEventEmission: true },
          );
          const personRepo = this.workspaceOrmManager.getRepository('person', {
            shouldSkipEventEmission: true,
          });
          const opportunityRepo = this.workspaceOrmManager.getRepository(
            'opportunity',
            { shouldSkipEventEmission: true },
          );

          let companyId: string | null = null;

          if (lead.companyName) {
            const company = await companyRepo.save({
              name: lead.companyName,
            });

            companyId = String(company.id);
          }

          const person = await personRepo.save({
            name: {
              firstName: lead.firstName,
              lastName: lead.lastName,
            },
            emails: lead.email
              ? { primaryEmail: lead.email, additionalEmails: [] }
              : undefined,
            jobTitle: lead.title ?? undefined,
            companyId: companyId ?? undefined,
          });

          const personId = String(person.id);
          let opportunityId: string | null = null;

          if (options.createOpportunity !== false) {
            const opportunity = await opportunityRepo.save({
              name:
                options.opportunityName?.trim() ||
                `${lead.companyName ?? `${lead.firstName} ${lead.lastName}`} Opportunity`,
              stage: options.opportunityStage || 'NEW',
              amount: {
                amountMicros: Math.round(
                  Number(lead.estimatedValue ?? 0) * 1_000_000,
                ),
                currencyCode: lead.currencyCode || 'USD',
              },
              companyId: companyId ?? undefined,
              pointOfContactId: personId,
            });

            opportunityId = String(opportunity.id);
          }

          return { companyId, personId, opportunityId };
        },
        authContext,
      );

    lead.status = 'CONVERTED';
    lead.convertedAt = new Date();
    lead.convertedCompanyId = createdIds.companyId;
    lead.convertedPersonId = createdIds.personId;
    lead.convertedOpportunityId = createdIds.opportunityId;

    const saved = await this.leadRepository.save(lead);

    return this.toLeadRecord(saved);
  }

  async listProducts(workspaceId: string): Promise<ProductRecord[]> {
    const products = await this.productRepository.find({
      where: { workspaceId },
      order: { createdAt: 'DESC' },
    });

    return products.map((product) => ({
      ...product,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    }));
  }

  async createProduct(
    workspaceId: string,
    input: {
      name: string;
      sku: string;
      category?: string | null;
      description?: string | null;
      defaultUnitPrice: number;
      currencyCode?: string;
    },
  ): Promise<ProductRecord> {
    const product = this.productRepository.create({
      workspaceId,
      name: input.name.trim(),
      sku: input.sku.trim(),
      category: input.category ?? null,
      description: input.description ?? null,
      defaultUnitPrice: Number(input.defaultUnitPrice ?? 0),
      currencyCode: input.currencyCode ?? 'USD',
      isActive: true,
    });

    const saved = await this.productRepository.save(product);

    return {
      ...saved,
      createdAt: saved.createdAt.toISOString(),
      updatedAt: saved.updatedAt.toISOString(),
    };
  }

  async listPriceBooks(workspaceId: string): Promise<PriceBookRecord[]> {
    const priceBooks = await this.priceBookRepository.find({
      where: { workspaceId },
      order: { createdAt: 'DESC' },
    });

    return priceBooks.map((book) => ({
      ...book,
      createdAt: book.createdAt.toISOString(),
      updatedAt: book.updatedAt.toISOString(),
    }));
  }

  async createPriceBook(
    workspaceId: string,
    input: {
      name: string;
      description?: string | null;
      currencyCode?: string;
      isStandard?: boolean;
    },
  ): Promise<PriceBookRecord> {
    const book = this.priceBookRepository.create({
      workspaceId,
      name: input.name.trim(),
      description: input.description ?? null,
      currencyCode: input.currencyCode ?? 'USD',
      isStandard: Boolean(input.isStandard),
      isActive: true,
    });

    const saved = await this.priceBookRepository.save(book);

    return {
      ...saved,
      createdAt: saved.createdAt.toISOString(),
      updatedAt: saved.updatedAt.toISOString(),
    };
  }

  async listPriceBookEntries(
    workspaceId: string,
    priceBookId: string,
  ): Promise<PriceBookEntryRecord[]> {
    const entries = await this.priceBookEntryRepository.find({
      where: { workspaceId, priceBookId },
    });

    if (entries.length === 0) {
      return [];
    }

    const products = await this.productRepository.find({
      where: {
        workspaceId,
        id: In(entries.map((entry) => entry.productId)),
      },
    });
    const productById = new Map(
      products.map((product) => [product.id, product]),
    );

    return entries.map((entry) => {
      const product = productById.get(entry.productId);

      return {
        id: entry.id,
        workspaceId: entry.workspaceId,
        priceBookId: entry.priceBookId,
        productId: entry.productId,
        productName: product?.name,
        productSku: product?.sku,
        unitPrice: entry.unitPrice,
        currencyCode: entry.currencyCode,
        useStandardPrice: entry.useStandardPrice,
        isActive: entry.isActive,
      };
    });
  }

  async upsertPriceBookEntry(
    workspaceId: string,
    input: {
      priceBookId: string;
      productId: string;
      unitPrice: number;
      currencyCode?: string;
      useStandardPrice?: boolean;
    },
  ): Promise<PriceBookEntryRecord> {
    const existing = await this.priceBookEntryRepository.findOne({
      where: {
        workspaceId,
        priceBookId: input.priceBookId,
        productId: input.productId,
      },
    });

    const entity =
      existing ??
      this.priceBookEntryRepository.create({
        workspaceId,
        priceBookId: input.priceBookId,
        productId: input.productId,
      });

    entity.unitPrice = Number(input.unitPrice ?? 0);
    entity.currencyCode = input.currencyCode ?? 'USD';
    entity.useStandardPrice = Boolean(input.useStandardPrice);
    entity.isActive = true;

    const saved = await this.priceBookEntryRepository.save(entity);

    return {
      id: saved.id,
      workspaceId: saved.workspaceId,
      priceBookId: saved.priceBookId,
      productId: saved.productId,
      unitPrice: saved.unitPrice,
      currencyCode: saved.currencyCode,
      useStandardPrice: saved.useStandardPrice,
      isActive: saved.isActive,
    };
  }

  async listQuotes(workspaceId: string): Promise<QuoteRecord[]> {
    const quotes = await this.quoteRepository.find({
      where: { workspaceId },
      order: { createdAt: 'DESC' },
    });

    if (quotes.length === 0) {
      return [];
    }

    const lineItems = await this.quoteLineItemRepository.find({
      where: {
        workspaceId,
        quoteId: In(quotes.map((quote) => quote.id)),
      },
      order: { createdAt: 'ASC' },
    });

    const linesByQuoteId = new Map<string, VigilantQuoteLineItemEntity[]>();

    for (const line of lineItems) {
      const group = linesByQuoteId.get(line.quoteId) ?? [];

      group.push(line);
      linesByQuoteId.set(line.quoteId, group);
    }

    return quotes.map((quote) =>
      this.toQuoteRecord(quote, linesByQuoteId.get(quote.id) ?? []),
    );
  }

  async getQuoteById(
    workspaceId: string,
    quoteId: string,
  ): Promise<QuoteRecord> {
    const quote = await this.quoteRepository.findOne({
      where: { id: quoteId, workspaceId },
    });

    if (!isDefined(quote)) {
      throw new NotFoundException(`Quote ${quoteId} not found`);
    }

    const lineItems = await this.quoteLineItemRepository.find({
      where: { workspaceId, quoteId: quote.id },
      order: { createdAt: 'ASC' },
    });

    return this.toQuoteRecord(quote, lineItems);
  }

  async createQuote(
    workspaceId: string,
    input: {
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
  ): Promise<QuoteRecord> {
    const discountPercent = Number(input.discountPercent ?? 0);
    const taxRatePercent = Number(input.taxRatePercent ?? 0);
    const totals = computeQuoteTotals({
      lineItems: input.lineItems,
      discountPercent,
      taxRatePercent,
    });

    const quoteNumber = `Q-${Date.now().toString().slice(-6)}`;
    const quoteEntity = this.quoteRepository.create({
      workspaceId,
      quoteNumber,
      name: input.name.trim(),
      opportunityId: input.opportunityId ?? null,
      companyId: input.companyId ?? null,
      contactId: input.contactId ?? null,
      priceBookId: input.priceBookId ?? null,
      status: 'DRAFT',
      currencyCode: input.currencyCode ?? 'USD',
      discountPercent,
      taxRatePercent,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      taxAmount: totals.taxAmount,
      grandTotal: totals.grandTotal,
      validUntil: input.validUntil ?? null,
      terms: input.terms ?? null,
    });

    const savedQuote = await this.quoteRepository.save(quoteEntity);
    const savedLineItems = await this.quoteLineItemRepository.save(
      input.lineItems.map((line, index) =>
        this.quoteLineItemRepository.create({
          workspaceId,
          quoteId: savedQuote.id,
          productId: line.productId ?? null,
          name: line.name.trim(),
          description: line.description ?? null,
          quantity: Number(line.quantity),
          unitPrice: Number(line.unitPrice),
          discountPercent: Number(line.discountPercent ?? 0),
          lineTotal: totals.lineTotals[index] ?? 0,
        }),
      ),
    );

    return this.toQuoteRecord(savedQuote, savedLineItems);
  }

  async updateQuoteStatus(
    workspaceId: string,
    quoteId: string,
    status: QuoteStatus,
  ): Promise<QuoteRecord> {
    const quote = await this.quoteRepository.findOne({
      where: { id: quoteId, workspaceId },
    });

    if (!isDefined(quote)) {
      throw new NotFoundException(`Quote ${quoteId} not found`);
    }

    quote.status = status;
    await this.quoteRepository.save(quote);

    return this.getQuoteById(workspaceId, quoteId);
  }

  async exportQuotePdf(
    workspaceId: string,
    quoteId: string,
    workspaceName: string,
  ): Promise<{ quoteNumber: string; buffer: Buffer }> {
    const quote = await this.getQuoteById(workspaceId, quoteId);
    const buffer = await renderQuoteToPdfBuffer(quote, workspaceName);

    return { quoteNumber: quote.quoteNumber, buffer };
  }

  async upsertForecastQuota(
    workspaceId: string,
    input: {
      period: string;
      ownerMemberId: string;
      ownerName: string;
      quotaAmount: number;
      currencyCode?: string;
    },
  ): Promise<VigilantForecastQuotaEntity> {
    const existing = await this.forecastQuotaRepository.findOne({
      where: {
        workspaceId,
        period: input.period,
        ownerMemberId: input.ownerMemberId,
      },
    });

    const entity =
      existing ??
      this.forecastQuotaRepository.create({
        workspaceId,
        period: input.period,
        ownerMemberId: input.ownerMemberId,
      });

    entity.ownerName = input.ownerName;
    entity.quotaAmount = Number(input.quotaAmount);
    entity.currencyCode = input.currencyCode ?? 'USD';

    return this.forecastQuotaRepository.save(entity);
  }

  async upsertForecastOverride(
    workspaceId: string,
    input: {
      period: string;
      ownerMemberId: string;
      category: ForecastCategory;
      adjustedAmount: number;
      note?: string | null;
      updatedByMemberId?: string | null;
    },
  ): Promise<VigilantForecastOverrideEntity> {
    const existing = await this.forecastOverrideRepository.findOne({
      where: {
        workspaceId,
        period: input.period,
        ownerMemberId: input.ownerMemberId,
        category: input.category,
      },
    });

    const entity =
      existing ??
      this.forecastOverrideRepository.create({
        workspaceId,
        period: input.period,
        ownerMemberId: input.ownerMemberId,
        category: input.category,
      });

    entity.adjustedAmount = Number(input.adjustedAmount);
    entity.note = input.note ?? null;
    entity.updatedByMemberId = input.updatedByMemberId ?? null;

    return this.forecastOverrideRepository.save(entity);
  }

  async getForecastSummary(
    workspaceId: string,
    period: string,
  ): Promise<ForecastOwnerSummary[]> {
    const [quotas, overrides, opportunities] = await Promise.all([
      this.forecastQuotaRepository.find({ where: { workspaceId, period } }),
      this.forecastOverrideRepository.find({ where: { workspaceId, period } }),
      this.fetchWorkspaceOpportunitiesSafe(workspaceId),
    ]);

    const summaryByOwner = new Map<string, ForecastOwnerSummary>();

    const ensureOwner = (
      ownerMemberId: string,
      ownerName: string,
      currencyCode: string,
    ): ForecastOwnerSummary => {
      const existing = summaryByOwner.get(ownerMemberId);

      if (isDefined(existing)) {
        return existing;
      }

      const created: ForecastOwnerSummary = {
        ownerMemberId,
        ownerName,
        period,
        currencyCode,
        quotaAmount: 0,
        pipelineAmount: 0,
        bestCaseAmount: 0,
        commitAmount: 0,
        closedAmount: 0,
        effectiveCommitAmount: 0,
        attainmentPercent: 0,
        overrides: [],
      };

      summaryByOwner.set(ownerMemberId, created);

      return created;
    };

    for (const quota of quotas) {
      const owner = ensureOwner(
        quota.ownerMemberId,
        quota.ownerName,
        quota.currencyCode,
      );

      owner.quotaAmount = quota.quotaAmount;
    }

    for (const opportunity of opportunities) {
      const ownerId =
        typeof opportunity.createdBy?.workspaceMemberId === 'string'
          ? opportunity.createdBy.workspaceMemberId
          : 'team';
      const ownerName =
        typeof opportunity.createdBy?.name === 'string'
          ? opportunity.createdBy.name
          : 'Sales Team';
      const amountMicros = Number(opportunity.amount?.amountMicros ?? 0);
      const amount = Math.round((amountMicros / 1_000_000) * 100) / 100;
      const stage = String(opportunity.stage ?? 'NEW').toUpperCase();
      const owner = ensureOwner(ownerId, ownerName, 'USD');

      if (stage.includes('WON') || stage === 'CLOSED_WON') {
        owner.closedAmount += amount;
      } else if (stage.includes('PROPOSAL') || stage.includes('NEGOTIATION')) {
        owner.commitAmount += amount;
      } else if (stage.includes('MEETING') || stage.includes('QUALIFIED')) {
        owner.bestCaseAmount += amount;
      } else if (!stage.includes('LOST')) {
        owner.pipelineAmount += amount;
      }
    }

    for (const override of overrides) {
      const owner = ensureOwner(
        override.ownerMemberId,
        override.ownerMemberId,
        'USD',
      );

      owner.overrides.push({
        id: override.id,
        workspaceId: override.workspaceId,
        period: override.period,
        ownerMemberId: override.ownerMemberId,
        category: override.category,
        adjustedAmount: override.adjustedAmount,
        note: override.note,
        updatedByMemberId: override.updatedByMemberId,
        updatedAt: override.updatedAt.toISOString(),
      });
    }

    return Array.from(summaryByOwner.values()).map((summary) => {
      const commitOverride = summary.overrides.find(
        (item) => item.category === 'COMMIT',
      );
      const effectiveCommitAmount =
        commitOverride?.adjustedAmount ??
        summary.commitAmount + summary.closedAmount;
      const attainmentPercent =
        summary.quotaAmount > 0
          ? Math.round((summary.closedAmount / summary.quotaAmount) * 1000) / 10
          : 0;

      return {
        ...summary,
        effectiveCommitAmount,
        attainmentPercent,
      };
    });
  }

  private async fetchWorkspaceOpportunitiesSafe(workspaceId: string): Promise<
    Array<{
      stage?: string;
      amount?: { amountMicros?: number | string | null };
      createdBy?: { workspaceMemberId?: string | null; name?: string | null };
    }>
  > {
    try {
      const authContext = buildSystemAuthContext(workspaceId);

      return await this.workspaceOrmManager.executeInWorkspaceContext(
        async () => {
          const repo = this.workspaceOrmManager.getRepository('opportunity', {
            shouldSkipEventEmission: true,
          });

          return (await repo.find({ take: 500 })) as Array<{
            stage?: string;
            amount?: { amountMicros?: number | string | null };
            createdBy?: {
              workspaceMemberId?: string | null;
              name?: string | null;
            };
          }>;
        },
        authContext,
      );
    } catch {
      return [];
    }
  }

  private toLeadRecord = (entity: VigilantLeadEntity): LeadRecord => ({
    id: entity.id,
    workspaceId: entity.workspaceId,
    firstName: entity.firstName,
    lastName: entity.lastName,
    email: entity.email,
    phone: entity.phone,
    companyName: entity.companyName,
    title: entity.title,
    source: entity.source,
    status: entity.status,
    rating: entity.rating,
    score: entity.score,
    currencyCode: entity.currencyCode,
    estimatedValue: entity.estimatedValue,
    notes: entity.notes,
    ownerMemberId: entity.ownerMemberId,
    convertedAt: entity.convertedAt ? entity.convertedAt.toISOString() : null,
    convertedCompanyId: entity.convertedCompanyId,
    convertedPersonId: entity.convertedPersonId,
    convertedOpportunityId: entity.convertedOpportunityId,
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  });

  private toQuoteRecord = (
    entity: VigilantQuoteEntity,
    lineItems: VigilantQuoteLineItemEntity[],
  ): QuoteRecord => ({
    id: entity.id,
    workspaceId: entity.workspaceId,
    quoteNumber: entity.quoteNumber,
    name: entity.name,
    opportunityId: entity.opportunityId,
    companyId: entity.companyId,
    contactId: entity.contactId,
    priceBookId: entity.priceBookId,
    status: entity.status,
    currencyCode: entity.currencyCode,
    discountPercent: entity.discountPercent,
    taxRatePercent: entity.taxRatePercent,
    subtotal: entity.subtotal,
    discountAmount: entity.discountAmount,
    taxAmount: entity.taxAmount,
    grandTotal: entity.grandTotal,
    validUntil: entity.validUntil,
    terms: entity.terms,
    lineItems: lineItems.map((line) => ({
      id: line.id,
      quoteId: line.quoteId,
      productId: line.productId,
      name: line.name,
      description: line.description,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discountPercent: line.discountPercent,
      lineTotal: line.lineTotal,
    })),
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  });
}
