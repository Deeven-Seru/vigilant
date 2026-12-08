import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  type ReportDefinitionRecord,
  type ReportFilterRule,
  type ReportRunResult,
  type ReportSubscriptionRecord,
  type RollupAggregateOperation,
  type StageHistoryRecord,
} from 'twenty-shared/types';
import {
  computeStageDurationHours,
  evaluateRollupValues,
  isDefined,
} from 'twenty-shared/utils';
import { IsNull, Repository } from 'typeorm';

import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import {
  VigilantReportDefinitionEntity,
  VigilantReportSubscriptionEntity,
  VigilantStageHistoryEntity,
} from 'src/engine/core-modules/vigilant/entities/vigilant-platform-analytics-security.entities';
import {
  VigilantLeadEntity,
  VigilantQuoteEntity,
} from 'src/engine/core-modules/vigilant/entities/vigilant-sales.entities';
import { VigilantSupportCaseEntity } from 'src/engine/core-modules/vigilant/entities/vigilant-service.entities';

@Injectable()
export class VigilantAnalyticsService {
  constructor(
    @InjectRepository(VigilantReportDefinitionEntity)
    private readonly reportRepository: Repository<VigilantReportDefinitionEntity>,
    @InjectRepository(VigilantStageHistoryEntity)
    private readonly stageHistoryRepository: Repository<VigilantStageHistoryEntity>,
    @InjectRepository(VigilantReportSubscriptionEntity)
    private readonly subscriptionRepository: Repository<VigilantReportSubscriptionEntity>,
    @InjectRepository(VigilantLeadEntity)
    private readonly leadRepository: Repository<VigilantLeadEntity>,
    @InjectRepository(VigilantQuoteEntity)
    private readonly quoteRepository: Repository<VigilantQuoteEntity>,
    @InjectRepository(VigilantSupportCaseEntity)
    private readonly caseRepository: Repository<VigilantSupportCaseEntity>,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
  ) {}

  async listReports(workspaceId: string): Promise<ReportDefinitionRecord[]> {
    const reports = await this.reportRepository.find({
      where: { workspaceId },
      order: { createdAt: 'DESC' },
    });

    return reports.map((report) => ({
      ...report,
      createdAt: report.createdAt.toISOString(),
    }));
  }

  async createReport(
    workspaceId: string,
    input: {
      name: string;
      reportType: string;
      primaryObjectName: string;
      selectedColumns: string[];
      groupByField?: string | null;
      aggregateOperation?: RollupAggregateOperation;
      aggregateField?: string | null;
      filters?: ReportFilterRule[];
      chartType?: 'TABLE' | 'BAR' | 'PIE';
    },
  ): Promise<ReportDefinitionRecord> {
    const entity = this.reportRepository.create({
      workspaceId,
      name: input.name.trim(),
      reportType: input.reportType.trim(),
      primaryObjectName: input.primaryObjectName.trim(),
      selectedColumns: input.selectedColumns,
      groupByField: input.groupByField ?? null,
      aggregateOperation: input.aggregateOperation ?? 'COUNT',
      aggregateField: input.aggregateField ?? null,
      filters: input.filters ?? [],
      chartType: input.chartType ?? 'TABLE',
    });

    const saved = await this.reportRepository.save(entity);

    return {
      ...saved,
      createdAt: saved.createdAt.toISOString(),
    };
  }

  async runReport(
    workspaceId: string,
    reportId: string,
  ): Promise<ReportRunResult> {
    const report = await this.reportRepository.findOne({
      where: { id: reportId, workspaceId },
    });

    if (!isDefined(report)) {
      throw new NotFoundException(`Report ${reportId} not found`);
    }

    const sourceRows = await this.loadObjectRows(
      workspaceId,
      report.primaryObjectName,
    );

    const filteredRows = sourceRows.filter((row) =>
      this.matchesAllFilters(row, report.filters ?? []),
    );

    const columns =
      report.selectedColumns.length > 0
        ? report.selectedColumns
        : Object.keys(filteredRows[0] ?? {}).slice(0, 6);

    const groupMap = new Map<string, Record<string, unknown>[]>();
    const groupField = report.groupByField;

    for (const row of filteredRows) {
      const groupKey = groupField
        ? String(this.extractScalarValue(row[groupField]) ?? 'Unspecified')
        : 'All Records';
      const bucket = groupMap.get(groupKey) ?? [];

      bucket.push(row);
      groupMap.set(groupKey, bucket);
    }

    const groups = Array.from(groupMap.entries()).map(([key, bucket]) => {
      const numericValues = report.aggregateField
        ? bucket
            .map((row) =>
              Number(this.extractScalarValue(row[report.aggregateField!])),
            )
            .filter((value) => !Number.isNaN(value))
        : bucket.map(() => 1);

      return {
        key,
        count: bucket.length,
        aggregateValue: evaluateRollupValues(
          numericValues,
          report.aggregateOperation,
        ),
      };
    });

    const projectedRows = filteredRows.map((row) => {
      const projected: Record<string, unknown> = {};

      for (const column of columns) {
        projected[column] = this.extractScalarValue(row[column]);
      }

      return projected;
    });

    return {
      columns,
      rows: projectedRows,
      groups,
      totalRows: projectedRows.length,
    };
  }

  async exportReportCsv(
    workspaceId: string,
    reportId: string,
  ): Promise<string> {
    const result = await this.runReport(workspaceId, reportId);
    const escapeCell = (value: unknown) => {
      const text = String(value ?? '');

      return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };

    const header = result.columns.map(escapeCell).join(',');
    const lines = result.rows.map((row) =>
      result.columns.map((column) => escapeCell(row[column])).join(','),
    );

    return [header, ...lines].join('\n');
  }

  async recordStageTransition(
    workspaceId: string,
    input: {
      objectName: string;
      recordId: string;
      recordLabel: string;
      toStage: string;
      at?: Date;
    },
  ): Promise<StageHistoryRecord> {
    const timestamp = input.at ?? new Date();
    const openEntry = await this.stageHistoryRepository.findOne({
      where: {
        workspaceId,
        objectName: input.objectName,
        recordId: input.recordId,
        exitedAt: IsNull(),
      },
      order: { enteredAt: 'DESC' },
    });

    let fromStage: string | null = null;

    if (isDefined(openEntry)) {
      fromStage = openEntry.toStage;
      openEntry.exitedAt = timestamp;
      openEntry.durationHours = computeStageDurationHours({
        enteredAt: openEntry.enteredAt,
        exitedAt: timestamp,
      });
      await this.stageHistoryRepository.save(openEntry);
    }

    const created = this.stageHistoryRepository.create({
      workspaceId,
      objectName: input.objectName,
      recordId: input.recordId,
      recordLabel: input.recordLabel,
      fromStage,
      toStage: input.toStage,
      enteredAt: timestamp,
      exitedAt: null,
      durationHours: null,
    });
    const saved = await this.stageHistoryRepository.save(created);

    return this.toStageHistoryRecord(saved);
  }

  async listStageHistory(
    workspaceId: string,
    objectName?: string,
  ): Promise<StageHistoryRecord[]> {
    const entries = await this.stageHistoryRepository.find({
      where: objectName ? { workspaceId, objectName } : { workspaceId },
      order: { enteredAt: 'DESC' },
      take: 200,
    });

    return entries.map(this.toStageHistoryRecord);
  }

  async getStageVelocitySummary(
    workspaceId: string,
    objectName?: string,
  ): Promise<
    Array<{
      stage: string;
      transitions: number;
      averageHours: number;
    }>
  > {
    const entries = await this.listStageHistory(workspaceId, objectName);
    const byStage = new Map<string, { count: number; durations: number[] }>();

    for (const entry of entries) {
      const stats = byStage.get(entry.toStage) ?? { count: 0, durations: [] };

      stats.count += 1;
      if (isDefined(entry.durationHours)) {
        stats.durations.push(entry.durationHours);
      }
      byStage.set(entry.toStage, stats);
    }

    return Array.from(byStage.entries()).map(([stage, stats]) => ({
      stage,
      transitions: stats.count,
      averageHours: evaluateRollupValues(stats.durations, 'AVG'),
    }));
  }

  async listReportSubscriptions(
    workspaceId: string,
  ): Promise<ReportSubscriptionRecord[]> {
    const [subscriptions, reports] = await Promise.all([
      this.subscriptionRepository.find({
        where: { workspaceId },
        order: { createdAt: 'DESC' },
      }),
      this.reportRepository.find({ where: { workspaceId } }),
    ]);

    const reportNameById = new Map(
      reports.map((report) => [report.id, report.name]),
    );

    return subscriptions.map((sub) => ({
      id: sub.id,
      workspaceId: sub.workspaceId,
      reportId: sub.reportId,
      reportName: reportNameById.get(sub.reportId),
      recipientEmails: sub.recipientEmails ?? [],
      cronExpression: sub.cronExpression,
      isActive: sub.isActive,
      lastRunAt: sub.lastRunAt ? sub.lastRunAt.toISOString() : null,
    }));
  }

  async createReportSubscription(
    workspaceId: string,
    input: {
      reportId: string;
      recipientEmails: string[];
      cronExpression?: string;
    },
  ): Promise<ReportSubscriptionRecord> {
    const report = await this.reportRepository.findOne({
      where: { id: input.reportId, workspaceId },
    });

    if (!isDefined(report)) {
      throw new NotFoundException(`Report ${input.reportId} not found`);
    }

    const sub = this.subscriptionRepository.create({
      workspaceId,
      reportId: report.id,
      recipientEmails: input.recipientEmails,
      cronExpression: input.cronExpression?.trim() || '0 8 * * 1',
      isActive: true,
      lastRunAt: null,
    });
    const saved = await this.subscriptionRepository.save(sub);

    return {
      id: saved.id,
      workspaceId: saved.workspaceId,
      reportId: saved.reportId,
      reportName: report.name,
      recipientEmails: saved.recipientEmails ?? [],
      cronExpression: saved.cronExpression,
      isActive: saved.isActive,
      lastRunAt: null,
    };
  }

  async listActiveSubscriptionsForCron(): Promise<
    VigilantReportSubscriptionEntity[]
  > {
    return this.subscriptionRepository.find({ where: { isActive: true } });
  }

  async markSubscriptionRun(subscriptionId: string): Promise<void> {
    await this.subscriptionRepository.update(
      { id: subscriptionId },
      { lastRunAt: new Date() },
    );
  }

  private async loadObjectRows(
    workspaceId: string,
    objectName: string,
  ): Promise<Record<string, unknown>[]> {
    const normalized = objectName.toLowerCase();

    if (normalized === 'lead' || normalized === 'leads') {
      const leads = await this.leadRepository.find({ where: { workspaceId } });

      return leads as unknown as Record<string, unknown>[];
    }

    if (normalized === 'quote' || normalized === 'quotes') {
      const quotes = await this.quoteRepository.find({
        where: { workspaceId },
      });

      return quotes as unknown as Record<string, unknown>[];
    }

    if (normalized === 'case' || normalized === 'cases') {
      const cases = await this.caseRepository.find({ where: { workspaceId } });

      return cases as unknown as Record<string, unknown>[];
    }

    try {
      const authContext = buildSystemAuthContext(workspaceId);

      return await this.workspaceOrmManager.executeInWorkspaceContext(
        async () => {
          const repo = this.workspaceOrmManager.getRepository(objectName, {
            shouldSkipEventEmission: true,
          });

          return (await repo.find({ take: 500 })) as Record<string, unknown>[];
        },
        authContext,
      );
    } catch {
      return [];
    }
  }

  private matchesAllFilters(
    row: Record<string, unknown>,
    filters: ReportFilterRule[],
  ): boolean {
    return filters.every((filter) => {
      const raw = this.extractScalarValue(row[filter.field]);
      const left = String(raw ?? '').toLowerCase();
      const right = filter.value.toLowerCase();

      switch (filter.operator) {
        case 'eq':
          return left === right;
        case 'neq':
          return left !== right;
        case 'contains':
          return left.includes(right);
        case 'gt':
          return Number(raw) > Number(filter.value);
        case 'lt':
          return Number(raw) < Number(filter.value);
      }
    });
  }

  private extractScalarValue(value: unknown): unknown {
    if (value === null || value === undefined) {
      return '';
    }

    if (typeof value === 'object' && !(value instanceof Date)) {
      const record = value as Record<string, unknown>;

      if ('amountMicros' in record) {
        return Number(record.amountMicros ?? 0) / 1_000_000;
      }

      if ('primaryEmail' in record) {
        return record.primaryEmail ?? '';
      }

      if ('firstName' in record || 'lastName' in record) {
        return `${String(record.firstName ?? '')} ${String(record.lastName ?? '')}`.trim();
      }

      return JSON.stringify(record);
    }

    return value instanceof Date ? value.toISOString() : value;
  }

  private toStageHistoryRecord = (
    entity: VigilantStageHistoryEntity,
  ): StageHistoryRecord => ({
    id: entity.id,
    workspaceId: entity.workspaceId,
    objectName: entity.objectName,
    recordId: entity.recordId,
    recordLabel: entity.recordLabel,
    fromStage: entity.fromStage,
    toStage: entity.toStage,
    enteredAt: entity.enteredAt.toISOString(),
    exitedAt: entity.exitedAt ? entity.exitedAt.toISOString() : null,
    durationHours: entity.durationHours,
  });
}
