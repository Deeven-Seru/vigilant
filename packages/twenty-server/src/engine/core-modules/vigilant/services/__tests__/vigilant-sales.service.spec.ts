import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

jest.mock('@react-pdf/renderer', () => ({
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  Font: { register: jest.fn() },
  StyleSheet: { create: (styles: unknown) => styles },
  renderToBuffer: jest.fn(async () => Buffer.from('%PDF-1.4\nVigilant Quote')),
}));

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
import { VigilantSalesService } from 'src/engine/core-modules/vigilant/services/vigilant-sales.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

describe('VigilantSalesService', () => {
  const workspaceId = '11111111-1111-1111-1111-111111111111';

  const makeMockRepo = () => ({
    create: jest.fn((value) => ({ id: 'gen-id', ...value })),
    save: jest.fn(async (value) =>
      Array.isArray(value)
        ? value.map((item, idx) => ({
            id: item.id ?? `item-${idx}`,
            createdAt: new Date('2026-12-01T00:00:00Z'),
            updatedAt: new Date('2026-12-01T00:00:00Z'),
            ...item,
          }))
        : {
            id: value.id ?? 'saved-id',
            createdAt: new Date('2026-12-01T00:00:00Z'),
            updatedAt: new Date('2026-12-01T00:00:00Z'),
            ...value,
          },
    ),
    find: jest.fn(async () => []),
    findOne: jest.fn(async () => null),
  });

  it('creates quotes with computed totals and generates a valid PDF buffer', async () => {
    const quoteRepo = makeMockRepo();
    const quoteLineRepo = makeMockRepo();

    const moduleRef = await Test.createTestingModule({
      providers: [
        VigilantSalesService,
        {
          provide: getRepositoryToken(VigilantLeadEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantProductEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantPriceBookEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantPriceBookEntryEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantQuoteEntity),
          useValue: quoteRepo,
        },
        {
          provide: getRepositoryToken(VigilantQuoteLineItemEntity),
          useValue: quoteLineRepo,
        },
        {
          provide: getRepositoryToken(VigilantForecastQuotaEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantForecastOverrideEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: WorkspaceOrmManager,
          useValue: {
            executeInWorkspaceContext: jest.fn(async (fn) => fn()),
            executeTransactionInWorkspaceContext: jest.fn(async (fn) => fn()),
            getRepository: jest.fn(),
          },
        },
      ],
    }).compile();

    const service = moduleRef.get(VigilantSalesService);

    const createdQuote = await service.createQuote(workspaceId, {
      name: 'Enterprise Annual Subscription',
      currencyCode: 'USD',
      discountPercent: 10,
      taxRatePercent: 8,
      lineItems: [
        {
          name: 'Vigilant Seats',
          quantity: 5,
          unitPrice: 100,
          discountPercent: 0,
        },
      ],
    });

    expect(createdQuote.subtotal).toBe(500);
    expect(createdQuote.discountAmount).toBe(50);
    expect(createdQuote.taxAmount).toBe(36);
    expect(createdQuote.grandTotal).toBe(486);

    quoteRepo.findOne.mockResolvedValueOnce({
      ...createdQuote,
      createdAt: new Date(createdQuote.createdAt),
      updatedAt: new Date(createdQuote.updatedAt),
    });
    quoteLineRepo.find.mockResolvedValueOnce(createdQuote.lineItems);

    const pdf = await service.exportQuotePdf(
      workspaceId,
      createdQuote.id,
      'Acme Corp',
    );

    expect(pdf.buffer.subarray(0, 4).toString('utf8')).toBe('%PDF');
  });

  it('converts a lead into workspace company, person, and opportunity records', async () => {
    const leadRepo = makeMockRepo();
    const companySave = jest.fn(async () => ({ id: 'comp-1' }));
    const personSave = jest.fn(async () => ({ id: 'pers-1' }));
    const opportunitySave = jest.fn(async () => ({ id: 'opp-1' }));

    leadRepo.findOne.mockResolvedValueOnce({
      id: 'lead-1',
      workspaceId,
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@analytical.io',
      companyName: 'Analytical Engine',
      title: 'CTO',
      status: 'QUALIFIED',
      rating: 'HOT',
      score: 90,
      currencyCode: 'USD',
      estimatedValue: 25000,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const ormManager = {
      executeInWorkspaceContext: jest.fn(async (fn) => fn()),
      executeTransactionInWorkspaceContext: jest.fn(async (fn) => fn()),
      getRepository: jest.fn((name: string) => {
        if (name === 'company') return { save: companySave };
        if (name === 'person') return { save: personSave };
        return { save: opportunitySave };
      }),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        VigilantSalesService,
        { provide: getRepositoryToken(VigilantLeadEntity), useValue: leadRepo },
        {
          provide: getRepositoryToken(VigilantProductEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantPriceBookEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantPriceBookEntryEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantQuoteEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantQuoteLineItemEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantForecastQuotaEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantForecastOverrideEntity),
          useValue: makeMockRepo(),
        },
        { provide: WorkspaceOrmManager, useValue: ormManager },
      ],
    }).compile();

    const service = moduleRef.get(VigilantSalesService);
    const converted = await service.convertLead(workspaceId, 'lead-1', {
      createOpportunity: true,
    });

    expect(converted.status).toBe('CONVERTED');
    expect(converted.convertedCompanyId).toBe('comp-1');
    expect(converted.convertedPersonId).toBe('pers-1');
    expect(converted.convertedOpportunityId).toBe('opp-1');
    expect(companySave).toHaveBeenCalledTimes(1);
    expect(personSave).toHaveBeenCalledTimes(1);
    expect(opportunitySave).toHaveBeenCalledTimes(1);
  });
});
