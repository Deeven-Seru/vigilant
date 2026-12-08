import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import {
  VigilantApprovalProcessEntity,
  VigilantApprovalRequestEntity,
  VigilantCurrencyRateEntity,
  VigilantEncryptionPolicyEntity,
  VigilantRecordTypeEntity,
  VigilantReportDefinitionEntity,
  VigilantReportSubscriptionEntity,
  VigilantRoleHierarchyNodeEntity,
  VigilantSecurityEventEntity,
  VigilantSharingRuleEntity,
  VigilantStageHistoryEntity,
} from 'src/engine/core-modules/vigilant/entities/vigilant-platform-analytics-security.entities';
import {
  VigilantLeadEntity,
  VigilantQuoteEntity,
} from 'src/engine/core-modules/vigilant/entities/vigilant-sales.entities';
import { VigilantSupportCaseEntity } from 'src/engine/core-modules/vigilant/entities/vigilant-service.entities';
import { VigilantAnalyticsService } from 'src/engine/core-modules/vigilant/services/vigilant-analytics.service';
import { VigilantPlatformService } from 'src/engine/core-modules/vigilant/services/vigilant-platform.service';
import { VigilantSecurityService } from 'src/engine/core-modules/vigilant/services/vigilant-security.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

describe('VigilantPlatform, Analytics, and Security services', () => {
  const workspaceId = '11111111-1111-1111-1111-111111111111';

  const makeMockRepo = () => ({
    create: jest.fn((value) => ({ id: 'gen-id', ...value })),
    save: jest.fn(async (value) => ({
      id: value.id ?? 'saved-id',
      createdAt: new Date('2026-12-01T10:00:00Z'),
      updatedAt: new Date('2026-12-01T10:00:00Z'),
      ...value,
    })),
    find: jest.fn(async () => []),
    findOne: jest.fn(async () => null),
    update: jest.fn(async () => ({ affected: 1 })),
  });

  it('progresses multi-step approval requests and validates record type stages', async () => {
    const processRepo = makeMockRepo();
    const requestRepo = makeMockRepo();
    const recordTypeRepo = makeMockRepo();

    processRepo.findOne.mockResolvedValue({
      id: 'proc-1',
      workspaceId,
      name: 'Deal Discount Approval',
      targetObjectName: 'quote',
      minAmountThreshold: 1000,
      approverIds: ['mgr-1', 'vp-1'],
      requireAllApprovers: true,
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        VigilantPlatformService,
        {
          provide: getRepositoryToken(VigilantApprovalProcessEntity),
          useValue: processRepo,
        },
        {
          provide: getRepositoryToken(VigilantApprovalRequestEntity),
          useValue: requestRepo,
        },
        {
          provide: getRepositoryToken(VigilantRecordTypeEntity),
          useValue: recordTypeRepo,
        },
      ],
    }).compile();

    const platform = moduleRef.get(VigilantPlatformService);

    const request = await platform.submitApprovalRequest(workspaceId, {
      processId: 'proc-1',
      targetRecordId: 'quote-1',
      targetRecordLabel: 'Q-1001',
      recordAmount: 2500,
    });

    expect(request.status).toBe('PENDING');
    expect(request.currentApproverId).toBe('mgr-1');

    requestRepo.findOne.mockResolvedValueOnce({
      ...request,
      createdAt: new Date(),
      decidedAt: null,
    });
    const afterStep1 = await platform.decideApprovalRequest(
      workspaceId,
      request.id,
      { decision: 'APPROVE', comments: 'LGTM step 1' },
    );

    expect(afterStep1.status).toBe('PENDING');
    expect(afterStep1.currentStepIndex).toBe(1);
    expect(afterStep1.currentApproverId).toBe('vp-1');

    requestRepo.findOne.mockResolvedValueOnce({
      ...afterStep1,
      createdAt: new Date(),
      decidedAt: null,
    });
    const afterStep2 = await platform.decideApprovalRequest(
      workspaceId,
      request.id,
      { decision: 'APPROVE', comments: 'Final approval' },
    );

    expect(afterStep2.status).toBe('APPROVED');

    recordTypeRepo.findOne.mockResolvedValue({
      id: 'rt-1',
      workspaceId,
      allowedStageValues: ['NEW', 'QUALIFIED', 'CLOSED_WON'],
    });
    const validCheck = await platform.validateStageForRecordType(
      workspaceId,
      'rt-1',
      'QUALIFIED',
    );
    const invalidCheck = await platform.validateStageForRecordType(
      workspaceId,
      'rt-1',
      'UNKNOWN_STAGE',
    );

    expect(validCheck.valid).toBe(true);
    expect(invalidCheck.valid).toBe(false);
  });

  it('runs custom reports, exports CSV, and tracks stage velocity history', async () => {
    const reportRepo = makeMockRepo();
    const stageHistoryRepo = makeMockRepo();
    const leadRepo = makeMockRepo();

    reportRepo.findOne.mockResolvedValue({
      id: 'rep-1',
      workspaceId,
      name: 'Hot Leads Pipeline',
      reportType: 'LEADS',
      primaryObjectName: 'lead',
      selectedColumns: ['firstName', 'status', 'estimatedValue'],
      groupByField: 'status',
      aggregateOperation: 'SUM',
      aggregateField: 'estimatedValue',
      filters: [{ field: 'status', operator: 'neq', value: 'UNQUALIFIED' }],
      chartType: 'BAR',
    });

    leadRepo.find.mockResolvedValue([
      { firstName: 'Ada', status: 'QUALIFIED', estimatedValue: 12000 },
      { firstName: 'Grace', status: 'QUALIFIED', estimatedValue: 8000 },
      { firstName: 'Bob', status: 'UNQUALIFIED', estimatedValue: 5000 },
    ]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        VigilantAnalyticsService,
        {
          provide: getRepositoryToken(VigilantReportDefinitionEntity),
          useValue: reportRepo,
        },
        {
          provide: getRepositoryToken(VigilantStageHistoryEntity),
          useValue: stageHistoryRepo,
        },
        {
          provide: getRepositoryToken(VigilantReportSubscriptionEntity),
          useValue: makeMockRepo(),
        },
        { provide: getRepositoryToken(VigilantLeadEntity), useValue: leadRepo },
        {
          provide: getRepositoryToken(VigilantQuoteEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantSupportCaseEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: WorkspaceOrmManager,
          useValue: {
            executeInWorkspaceContext: jest.fn(async (fn) => fn()),
            getRepository: jest.fn(),
          },
        },
      ],
    }).compile();

    const analytics = moduleRef.get(VigilantAnalyticsService);
    const runResult = await analytics.runReport(workspaceId, 'rep-1');

    expect(runResult.totalRows).toBe(2);
    expect(runResult.groups).toEqual([
      { key: 'QUALIFIED', count: 2, aggregateValue: 20000 },
    ]);

    const csv = await analytics.exportReportCsv(workspaceId, 'rep-1');

    expect(csv).toContain('firstName,status,estimatedValue');
    expect(csv).toContain('Ada,QUALIFIED,12000');

    stageHistoryRepo.findOne.mockResolvedValueOnce({
      id: 'sh-1',
      workspaceId,
      objectName: 'opportunity',
      recordId: 'opp-1',
      recordLabel: 'Acme Deal',
      fromStage: null,
      toStage: 'NEW',
      enteredAt: new Date('2026-12-01T10:00:00Z'),
      exitedAt: null,
      durationHours: null,
    });

    const transition = await analytics.recordStageTransition(workspaceId, {
      objectName: 'opportunity',
      recordId: 'opp-1',
      recordLabel: 'Acme Deal',
      toStage: 'QUALIFIED',
      at: new Date('2026-12-01T14:00:00Z'),
    });

    expect(transition.fromStage).toBe('NEW');
    expect(transition.toStage).toBe('QUALIFIED');
    expect(stageHistoryRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'sh-1', durationHours: 4 }),
    );
  });

  it('encrypts/decrypts with AES-256-GCM, converts currency, and resolves role hierarchy + sharing rules', async () => {
    const currencyRepo = makeMockRepo();
    const hierarchyRepo = makeMockRepo();
    const sharingRepo = makeMockRepo();

    currencyRepo.find.mockResolvedValue([
      { currencyCode: 'USD', rateToBase: 1, isActive: true },
      { currencyCode: 'EUR', rateToBase: 0.9, isActive: true },
    ]);
    hierarchyRepo.find.mockResolvedValue([
      { roleId: 'vp', roleLabel: 'VP Sales', parentRoleId: null },
      { roleId: 'mgr', roleLabel: 'Sales Manager', parentRoleId: 'vp' },
      { roleId: 'rep', roleLabel: 'Account Exec', parentRoleId: 'mgr' },
    ]);
    sharingRepo.find.mockResolvedValue([
      {
        id: 'sr-1',
        objectName: 'opportunity',
        sourceRoleId: 'partner-role',
        targetRoleId: 'rep',
        accessLevel: 'READ_WRITE',
        isActive: true,
      },
    ]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        VigilantSecurityService,
        {
          provide: getRepositoryToken(VigilantCurrencyRateEntity),
          useValue: currencyRepo,
        },
        {
          provide: getRepositoryToken(VigilantRoleHierarchyNodeEntity),
          useValue: hierarchyRepo,
        },
        {
          provide: getRepositoryToken(VigilantSharingRuleEntity),
          useValue: sharingRepo,
        },
        {
          provide: getRepositoryToken(VigilantSecurityEventEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantEncryptionPolicyEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: TwentyConfigService,
          useValue: { get: jest.fn(() => 'super-secret-app-key-for-tests') },
        },
      ],
    }).compile();

    const security = moduleRef.get(VigilantSecurityService);

    const encrypted = security.encryptFieldValue(workspaceId, '123-45-6789');

    expect(encrypted.startsWith('v1:aes256gcm:')).toBe(true);
    expect(security.decryptFieldValue(workspaceId, encrypted)).toBe(
      '123-45-6789',
    );
    expect(security.maskSensitiveValue('123-45-6789', 'LAST_4')).toContain(
      '6789',
    );

    const conversion = await security.convertWorkspaceCurrency(workspaceId, {
      amount: 90,
      fromCurrency: 'EUR',
      toCurrency: 'USD',
    });

    expect(conversion.convertedAmount).toBe(100);

    const effective = await security.resolveEffectiveRoleIds(
      workspaceId,
      'vp',
      'opportunity',
    );

    expect(effective.subordinateRoleIds).toEqual(['vp', 'mgr', 'rep']);
    expect(effective.sharedAccessByRoleId).toEqual({
      'partner-role': 'READ_WRITE',
    });
  });
});
