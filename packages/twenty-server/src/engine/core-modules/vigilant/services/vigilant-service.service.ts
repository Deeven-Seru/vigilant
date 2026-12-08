import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  type CasePriority,
  type CaseStatus,
  type EntitlementRecord,
  type EscalationRuleRecord,
  type KnowledgeArticleRecord,
  type KnowledgeArticleStatus,
  type SupportCaseRecord,
  type SupportQueueRecord,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In, Not, Repository } from 'typeorm';

import {
  VigilantCaseMilestoneEntity,
  VigilantEntitlementEntity,
  VigilantEscalationRuleEntity,
  VigilantKnowledgeArticleEntity,
  VigilantSupportCaseEntity,
  VigilantSupportQueueEntity,
} from 'src/engine/core-modules/vigilant/entities/vigilant-service.entities';

@Injectable()
export class VigilantServiceDeskService {
  constructor(
    @InjectRepository(VigilantSupportQueueEntity)
    private readonly queueRepository: Repository<VigilantSupportQueueEntity>,
    @InjectRepository(VigilantEscalationRuleEntity)
    private readonly escalationRuleRepository: Repository<VigilantEscalationRuleEntity>,
    @InjectRepository(VigilantEntitlementEntity)
    private readonly entitlementRepository: Repository<VigilantEntitlementEntity>,
    @InjectRepository(VigilantSupportCaseEntity)
    private readonly caseRepository: Repository<VigilantSupportCaseEntity>,
    @InjectRepository(VigilantCaseMilestoneEntity)
    private readonly milestoneRepository: Repository<VigilantCaseMilestoneEntity>,
    @InjectRepository(VigilantKnowledgeArticleEntity)
    private readonly knowledgeRepository: Repository<VigilantKnowledgeArticleEntity>,
  ) {}

  async listQueues(workspaceId: string): Promise<SupportQueueRecord[]> {
    const queues = await this.queueRepository.find({ where: { workspaceId } });

    return queues.map((queue) => ({
      id: queue.id,
      workspaceId: queue.workspaceId,
      name: queue.name,
      email: queue.email,
      memberIds: queue.memberIds ?? [],
      isActive: queue.isActive,
    }));
  }

  async createQueue(
    workspaceId: string,
    input: { name: string; email?: string | null; memberIds?: string[] },
  ): Promise<SupportQueueRecord> {
    const queue = this.queueRepository.create({
      workspaceId,
      name: input.name.trim(),
      email: input.email ?? null,
      memberIds: input.memberIds ?? [],
      isActive: true,
    });
    const saved = await this.queueRepository.save(queue);

    return {
      id: saved.id,
      workspaceId: saved.workspaceId,
      name: saved.name,
      email: saved.email,
      memberIds: saved.memberIds ?? [],
      isActive: saved.isActive,
    };
  }

  async listEscalationRules(
    workspaceId: string,
  ): Promise<EscalationRuleRecord[]> {
    return this.escalationRuleRepository.find({ where: { workspaceId } });
  }

  async createEscalationRule(
    workspaceId: string,
    input: {
      name: string;
      targetPriority: CasePriority;
      maxOpenMinutes: number;
      escalateToPriority: CasePriority;
      escalateToQueueId?: string | null;
    },
  ): Promise<EscalationRuleRecord> {
    const rule = this.escalationRuleRepository.create({
      workspaceId,
      name: input.name.trim(),
      targetPriority: input.targetPriority,
      maxOpenMinutes: Math.max(1, Number(input.maxOpenMinutes)),
      escalateToPriority: input.escalateToPriority,
      escalateToQueueId: input.escalateToQueueId ?? null,
      isActive: true,
    });

    return this.escalationRuleRepository.save(rule);
  }

  async listEntitlements(workspaceId: string): Promise<EntitlementRecord[]> {
    return this.entitlementRepository.find({ where: { workspaceId } });
  }

  async createEntitlement(
    workspaceId: string,
    input: {
      name: string;
      accountName?: string | null;
      firstResponseMinutes: number;
      resolutionMinutes: number;
    },
  ): Promise<EntitlementRecord> {
    const entitlement = this.entitlementRepository.create({
      workspaceId,
      name: input.name.trim(),
      accountName: input.accountName ?? null,
      firstResponseMinutes: Math.max(1, Number(input.firstResponseMinutes)),
      resolutionMinutes: Math.max(1, Number(input.resolutionMinutes)),
      isActive: true,
    });

    return this.entitlementRepository.save(entitlement);
  }

  async listCases(workspaceId: string): Promise<SupportCaseRecord[]> {
    const cases = await this.caseRepository.find({
      where: { workspaceId },
      order: { createdAt: 'DESC' },
    });

    if (cases.length === 0) {
      return [];
    }

    const milestones = await this.milestoneRepository.find({
      where: {
        workspaceId,
        caseId: In(cases.map((item) => item.id)),
      },
      order: { targetAt: 'ASC' },
    });

    const milestonesByCaseId = new Map<string, VigilantCaseMilestoneEntity[]>();

    for (const milestone of milestones) {
      const list = milestonesByCaseId.get(milestone.caseId) ?? [];

      list.push(milestone);
      milestonesByCaseId.set(milestone.caseId, list);
    }

    const nowMs = Date.now();

    return cases.map((supportCase) => {
      const caseMilestones = milestonesByCaseId.get(supportCase.id) ?? [];
      const hasViolation = caseMilestones.some(
        (milestone) =>
          milestone.isViolated ||
          (!isDefined(milestone.completedAt) &&
            milestone.targetAt.getTime() < nowMs),
      );

      return this.toCaseRecord(
        {
          ...supportCase,
          slaBreached: supportCase.slaBreached || hasViolation,
        },
        caseMilestones,
      );
    });
  }

  async createCase(
    workspaceId: string,
    input: {
      subject: string;
      description?: string | null;
      priority?: CasePriority;
      origin?: string;
      contactEmail?: string | null;
      queueId?: string | null;
      entitlementId?: string | null;
    },
  ): Promise<SupportCaseRecord> {
    let assignedOwnerId: string | null = null;

    if (input.queueId) {
      const queue = await this.queueRepository.findOne({
        where: { id: input.queueId, workspaceId },
      });

      if (queue && queue.memberIds.length > 0) {
        const count = await this.caseRepository.count({
          where: { workspaceId, queueId: queue.id },
        });

        assignedOwnerId = queue.memberIds[count % queue.memberIds.length];
      }
    }

    const entity = this.caseRepository.create({
      workspaceId,
      caseNumber: `CASE-${Date.now().toString().slice(-6)}`,
      subject: input.subject.trim(),
      description: input.description ?? null,
      status: 'NEW',
      priority: input.priority ?? 'MEDIUM',
      origin: input.origin ?? 'WEB',
      contactEmail: input.contactEmail ?? null,
      queueId: input.queueId ?? null,
      entitlementId: input.entitlementId ?? null,
      ownerMemberId: assignedOwnerId,
      isEscalated: false,
      slaBreached: false,
    });

    const savedCase = await this.caseRepository.save(entity);
    const milestones: VigilantCaseMilestoneEntity[] = [];

    if (input.entitlementId) {
      const entitlement = await this.entitlementRepository.findOne({
        where: { id: input.entitlementId, workspaceId },
      });

      if (entitlement) {
        const baseMs = savedCase.createdAt.getTime();
        const createdMilestones = await this.milestoneRepository.save([
          this.milestoneRepository.create({
            workspaceId,
            caseId: savedCase.id,
            name: 'First Response',
            targetAt: new Date(
              baseMs + entitlement.firstResponseMinutes * 60_000,
            ),
            completedAt: null,
            isViolated: false,
          }),
          this.milestoneRepository.create({
            workspaceId,
            caseId: savedCase.id,
            name: 'Resolution',
            targetAt: new Date(baseMs + entitlement.resolutionMinutes * 60_000),
            completedAt: null,
            isViolated: false,
          }),
        ]);

        milestones.push(...createdMilestones);
      }
    }

    return this.toCaseRecord(savedCase, milestones);
  }

  async updateCaseStatus(
    workspaceId: string,
    caseId: string,
    status: CaseStatus,
  ): Promise<SupportCaseRecord> {
    const supportCase = await this.caseRepository.findOne({
      where: { id: caseId, workspaceId },
    });

    if (!isDefined(supportCase)) {
      throw new NotFoundException(`Case ${caseId} not found`);
    }

    supportCase.status = status;
    supportCase.closedAt = status === 'CLOSED' ? new Date() : null;

    const saved = await this.caseRepository.save(supportCase);
    const milestones = await this.milestoneRepository.find({
      where: { workspaceId, caseId: saved.id },
    });

    return this.toCaseRecord(saved, milestones);
  }

  async completeMilestone(
    workspaceId: string,
    milestoneId: string,
  ): Promise<VigilantCaseMilestoneEntity> {
    const milestone = await this.milestoneRepository.findOne({
      where: { id: milestoneId, workspaceId },
    });

    if (!isDefined(milestone)) {
      throw new NotFoundException(`Milestone ${milestoneId} not found`);
    }

    const now = new Date();

    milestone.completedAt = now;
    milestone.isViolated = now.getTime() > milestone.targetAt.getTime();

    return this.milestoneRepository.save(milestone);
  }

  async evaluateEscalationRules(
    workspaceId: string,
    now: Date = new Date(),
  ): Promise<{ escalatedCount: number }> {
    const [rules, openCases] = await Promise.all([
      this.escalationRuleRepository.find({
        where: { workspaceId, isActive: true },
      }),
      this.caseRepository.find({
        where: { workspaceId, status: Not('CLOSED') },
      }),
    ]);

    let escalatedCount = 0;

    for (const supportCase of openCases) {
      const openMinutes =
        (now.getTime() - supportCase.createdAt.getTime()) / 60_000;
      const matchingRule = rules.find(
        (rule) =>
          rule.targetPriority === supportCase.priority &&
          openMinutes >= rule.maxOpenMinutes,
      );

      if (!isDefined(matchingRule)) {
        continue;
      }

      supportCase.priority = matchingRule.escalateToPriority;
      supportCase.status = 'ESCALATED';
      supportCase.isEscalated = true;

      if (matchingRule.escalateToQueueId) {
        supportCase.queueId = matchingRule.escalateToQueueId;
      }

      await this.caseRepository.save(supportCase);
      escalatedCount += 1;
    }

    return { escalatedCount };
  }

  async listKnowledgeArticles(
    workspaceId: string,
    query?: string,
  ): Promise<KnowledgeArticleRecord[]> {
    const articles = await this.knowledgeRepository.find({
      where: { workspaceId },
      order: { updatedAt: 'DESC' },
    });

    const normalizedQuery = query?.trim().toLowerCase() ?? '';
    const filtered = normalizedQuery
      ? articles.filter(
          (article) =>
            article.title.toLowerCase().includes(normalizedQuery) ||
            article.category.toLowerCase().includes(normalizedQuery) ||
            article.body.toLowerCase().includes(normalizedQuery),
        )
      : articles;

    return filtered.map(this.toKnowledgeArticleRecord);
  }

  async createKnowledgeArticle(
    workspaceId: string,
    input: {
      title: string;
      category?: string;
      summary?: string | null;
      body: string;
      status?: KnowledgeArticleStatus;
    },
  ): Promise<KnowledgeArticleRecord> {
    const slug = input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const article = this.knowledgeRepository.create({
      workspaceId,
      title: input.title.trim(),
      slug: `${slug || 'article'}-${Date.now().toString().slice(-4)}`,
      category: input.category?.trim() || 'General',
      summary: input.summary ?? null,
      body: input.body,
      status: input.status ?? 'DRAFT',
      viewCount: 0,
      helpfulCount: 0,
    });
    const saved = await this.knowledgeRepository.save(article);

    return this.toKnowledgeArticleRecord(saved);
  }

  async updateKnowledgeArticleStatus(
    workspaceId: string,
    articleId: string,
    status: KnowledgeArticleStatus,
  ): Promise<KnowledgeArticleRecord> {
    const article = await this.knowledgeRepository.findOne({
      where: { id: articleId, workspaceId },
    });

    if (!isDefined(article)) {
      throw new NotFoundException(`Knowledge article ${articleId} not found`);
    }

    article.status = status;
    const saved = await this.knowledgeRepository.save(article);

    return this.toKnowledgeArticleRecord(saved);
  }

  async markKnowledgeArticleHelpful(
    workspaceId: string,
    articleId: string,
  ): Promise<KnowledgeArticleRecord> {
    const article = await this.knowledgeRepository.findOne({
      where: { id: articleId, workspaceId },
    });

    if (!isDefined(article)) {
      throw new NotFoundException(`Knowledge article ${articleId} not found`);
    }

    article.helpfulCount += 1;
    article.viewCount += 1;
    const saved = await this.knowledgeRepository.save(article);

    return this.toKnowledgeArticleRecord(saved);
  }

  private toCaseRecord = (
    entity: VigilantSupportCaseEntity,
    milestones: VigilantCaseMilestoneEntity[],
  ): SupportCaseRecord => ({
    id: entity.id,
    workspaceId: entity.workspaceId,
    caseNumber: entity.caseNumber,
    subject: entity.subject,
    description: entity.description,
    status: entity.status,
    priority: entity.priority,
    origin: entity.origin,
    contactEmail: entity.contactEmail,
    queueId: entity.queueId,
    entitlementId: entity.entitlementId,
    ownerMemberId: entity.ownerMemberId,
    isEscalated: entity.isEscalated,
    slaBreached: entity.slaBreached,
    closedAt: entity.closedAt ? entity.closedAt.toISOString() : null,
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
    milestones: milestones.map((milestone) => ({
      id: milestone.id,
      caseId: milestone.caseId,
      name: milestone.name,
      targetAt: milestone.targetAt.toISOString(),
      completedAt: milestone.completedAt
        ? milestone.completedAt.toISOString()
        : null,
      isViolated: milestone.isViolated,
    })),
  });

  private toKnowledgeArticleRecord = (
    entity: VigilantKnowledgeArticleEntity,
  ): KnowledgeArticleRecord => ({
    id: entity.id,
    workspaceId: entity.workspaceId,
    title: entity.title,
    slug: entity.slug,
    category: entity.category,
    summary: entity.summary,
    body: entity.body,
    status: entity.status,
    viewCount: entity.viewCount,
    helpfulCount: entity.helpfulCount,
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  });
}
