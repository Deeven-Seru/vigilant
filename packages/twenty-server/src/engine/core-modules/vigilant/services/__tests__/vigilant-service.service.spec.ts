import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import {
  VigilantCaseMilestoneEntity,
  VigilantEntitlementEntity,
  VigilantEscalationRuleEntity,
  VigilantKnowledgeArticleEntity,
  VigilantSupportCaseEntity,
  VigilantSupportQueueEntity,
} from 'src/engine/core-modules/vigilant/entities/vigilant-service.entities';
import { VigilantServiceDeskService } from 'src/engine/core-modules/vigilant/services/vigilant-service.service';

describe('VigilantServiceDeskService', () => {
  const workspaceId = '11111111-1111-1111-1111-111111111111';

  const makeMockRepo = () => ({
    create: jest.fn((value) => ({ id: 'gen-id', ...value })),
    save: jest.fn(async (value) =>
      Array.isArray(value)
        ? value.map((item, idx) => ({
            id: item.id ?? `m-${idx}`,
            ...item,
          }))
        : {
            id: value.id ?? 'saved-id',
            createdAt: new Date('2026-12-01T10:00:00Z'),
            updatedAt: new Date('2026-12-01T10:00:00Z'),
            ...value,
          },
    ),
    find: jest.fn(async () => []),
    findOne: jest.fn(async () => null),
    count: jest.fn(async () => 0),
  });

  it('creates a case with round-robin queue assignment and SLA entitlement milestones', async () => {
    const queueRepo = makeMockRepo();
    const entitlementRepo = makeMockRepo();
    const caseRepo = makeMockRepo();
    const milestoneRepo = makeMockRepo();

    queueRepo.findOne.mockResolvedValueOnce({
      id: 'q-1',
      workspaceId,
      memberIds: ['agent-a', 'agent-b'],
    });
    caseRepo.count.mockResolvedValueOnce(1);
    entitlementRepo.findOne.mockResolvedValueOnce({
      id: 'ent-1',
      workspaceId,
      firstResponseMinutes: 15,
      resolutionMinutes: 240,
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        VigilantServiceDeskService,
        {
          provide: getRepositoryToken(VigilantSupportQueueEntity),
          useValue: queueRepo,
        },
        {
          provide: getRepositoryToken(VigilantEscalationRuleEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantEntitlementEntity),
          useValue: entitlementRepo,
        },
        {
          provide: getRepositoryToken(VigilantSupportCaseEntity),
          useValue: caseRepo,
        },
        {
          provide: getRepositoryToken(VigilantCaseMilestoneEntity),
          useValue: milestoneRepo,
        },
        {
          provide: getRepositoryToken(VigilantKnowledgeArticleEntity),
          useValue: makeMockRepo(),
        },
      ],
    }).compile();

    const service = moduleRef.get(VigilantServiceDeskService);
    const created = await service.createCase(workspaceId, {
      subject: 'SSO login redirect loop',
      priority: 'HIGH',
      queueId: 'q-1',
      entitlementId: 'ent-1',
    });

    expect(created.ownerMemberId).toBe('agent-b');
    expect(created.milestones).toHaveLength(2);
    expect(created.milestones.map((m) => m.name)).toEqual([
      'First Response',
      'Resolution',
    ]);
  });

  it('escalates overdue open cases matching active escalation rules', async () => {
    const ruleRepo = makeMockRepo();
    const caseRepo = makeMockRepo();

    ruleRepo.find.mockResolvedValueOnce([
      {
        id: 'rule-1',
        workspaceId,
        targetPriority: 'HIGH',
        maxOpenMinutes: 30,
        escalateToPriority: 'CRITICAL',
        escalateToQueueId: 'tier2-queue',
        isActive: true,
      },
    ]);
    caseRepo.find.mockResolvedValueOnce([
      {
        id: 'case-1',
        workspaceId,
        priority: 'HIGH',
        status: 'WORKING',
        isEscalated: false,
        createdAt: new Date('2026-12-01T10:00:00Z'),
      },
    ]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        VigilantServiceDeskService,
        {
          provide: getRepositoryToken(VigilantSupportQueueEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantEscalationRuleEntity),
          useValue: ruleRepo,
        },
        {
          provide: getRepositoryToken(VigilantEntitlementEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantSupportCaseEntity),
          useValue: caseRepo,
        },
        {
          provide: getRepositoryToken(VigilantCaseMilestoneEntity),
          useValue: makeMockRepo(),
        },
        {
          provide: getRepositoryToken(VigilantKnowledgeArticleEntity),
          useValue: makeMockRepo(),
        },
      ],
    }).compile();

    const service = moduleRef.get(VigilantServiceDeskService);
    const result = await service.evaluateEscalationRules(
      workspaceId,
      new Date('2026-12-01T10:45:00Z'),
    );

    expect(result.escalatedCount).toBe(1);
    expect(caseRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'case-1',
        priority: 'CRITICAL',
        status: 'ESCALATED',
        isEscalated: true,
        queueId: 'tier2-queue',
      }),
    );
  });
});
