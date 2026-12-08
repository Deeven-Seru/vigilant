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
  type CasePriority,
  type CaseStatus,
  type KnowledgeArticleStatus,
  type ReportFilterRule,
  type RollupAggregateOperation,
} from 'twenty-shared/types';

import { RestApiExceptionFilter } from 'src/engine/api/rest/rest-api-exception.filter';
import { AuthRestApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-rest-api-exception.filter';
import { UserEntity } from 'src/engine/core-modules/user/user.entity';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthUser } from 'src/engine/decorators/auth/auth-user.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { VigilantAnalyticsService } from 'src/engine/core-modules/vigilant/services/vigilant-analytics.service';
import { VigilantPlatformService } from 'src/engine/core-modules/vigilant/services/vigilant-platform.service';
import { VigilantSecurityService } from 'src/engine/core-modules/vigilant/services/vigilant-security.service';
import { VigilantServiceDeskService } from 'src/engine/core-modules/vigilant/services/vigilant-service.service';

@Controller(`${ApiPath.Rest}/vigilant`)
@UseGuards(JwtAuthGuard, NoPermissionGuard)
@UseFilters(RestApiExceptionFilter, AuthRestApiExceptionFilter)
export class VigilantEnterpriseController {
  constructor(
    private readonly serviceDesk: VigilantServiceDeskService,
    private readonly platformService: VigilantPlatformService,
    private readonly analyticsService: VigilantAnalyticsService,
    private readonly securityService: VigilantSecurityService,
  ) {}

  // Service Desk
  @Get('queues')
  listQueues(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.serviceDesk.listQueues(workspace.id);
  }

  @Post('queues')
  createQueue(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body() body: { name: string; email?: string | null; memberIds?: string[] },
  ) {
    return this.serviceDesk.createQueue(workspace.id, body);
  }

  @Get('escalation-rules')
  listEscalationRules(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.serviceDesk.listEscalationRules(workspace.id);
  }

  @Post('escalation-rules')
  createEscalationRule(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      name: string;
      targetPriority: CasePriority;
      maxOpenMinutes: number;
      escalateToPriority: CasePriority;
      escalateToQueueId?: string | null;
    },
  ) {
    return this.serviceDesk.createEscalationRule(workspace.id, body);
  }

  @Post('escalation-rules/evaluate')
  evaluateEscalationRules(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.serviceDesk.evaluateEscalationRules(workspace.id);
  }

  @Get('entitlements')
  listEntitlements(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.serviceDesk.listEntitlements(workspace.id);
  }

  @Post('entitlements')
  createEntitlement(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      name: string;
      accountName?: string | null;
      firstResponseMinutes: number;
      resolutionMinutes: number;
    },
  ) {
    return this.serviceDesk.createEntitlement(workspace.id, body);
  }

  @Get('cases')
  listCases(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.serviceDesk.listCases(workspace.id);
  }

  @Post('cases')
  createCase(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      subject: string;
      description?: string | null;
      priority?: CasePriority;
      origin?: string;
      contactEmail?: string | null;
      queueId?: string | null;
      entitlementId?: string | null;
    },
  ) {
    return this.serviceDesk.createCase(workspace.id, body);
  }

  @Patch('cases/:id/status')
  updateCaseStatus(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') id: string,
    @Body() body: { status: CaseStatus },
  ) {
    return this.serviceDesk.updateCaseStatus(workspace.id, id, body.status);
  }

  @Post('milestones/:id/complete')
  completeMilestone(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') id: string,
  ) {
    return this.serviceDesk.completeMilestone(workspace.id, id);
  }

  @Get('knowledge')
  listKnowledgeArticles(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Query('q') query?: string,
  ) {
    return this.serviceDesk.listKnowledgeArticles(workspace.id, query);
  }

  @Post('knowledge')
  createKnowledgeArticle(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      title: string;
      category?: string;
      summary?: string | null;
      body: string;
      status?: KnowledgeArticleStatus;
    },
  ) {
    return this.serviceDesk.createKnowledgeArticle(workspace.id, body);
  }

  @Patch('knowledge/:id/status')
  updateKnowledgeArticleStatus(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') id: string,
    @Body() body: { status: KnowledgeArticleStatus },
  ) {
    return this.serviceDesk.updateKnowledgeArticleStatus(
      workspace.id,
      id,
      body.status,
    );
  }

  @Post('knowledge/:id/helpful')
  markKnowledgeArticleHelpful(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') id: string,
  ) {
    return this.serviceDesk.markKnowledgeArticleHelpful(workspace.id, id);
  }

  // Platform Engine: Approvals & Record Types
  @Get('approval-processes')
  listApprovalProcesses(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.platformService.listApprovalProcesses(workspace.id);
  }

  @Post('approval-processes')
  createApprovalProcess(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      name: string;
      targetObjectName: string;
      entryCriteriaDescription?: string | null;
      minAmountThreshold?: number | null;
      approverIds: string[];
      requireAllApprovers?: boolean;
    },
  ) {
    return this.platformService.createApprovalProcess(workspace.id, body);
  }

  @Get('approval-requests')
  listApprovalRequests(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.platformService.listApprovalRequests(workspace.id);
  }

  @Post('approval-requests')
  submitApprovalRequest(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      processId: string;
      targetRecordId: string;
      targetRecordLabel: string;
      recordAmount?: number;
      submittedByMemberId?: string | null;
    },
  ) {
    return this.platformService.submitApprovalRequest(workspace.id, body);
  }

  @Post('approval-requests/:id/decide')
  decideApprovalRequest(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') id: string,
    @Body()
    body: {
      decision: 'APPROVE' | 'REJECT' | 'RECALL';
      comments?: string | null;
    },
  ) {
    return this.platformService.decideApprovalRequest(workspace.id, id, body);
  }

  @Get('record-types')
  listRecordTypes(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Query('objectName') objectName?: string,
  ) {
    return this.platformService.listRecordTypes(workspace.id, objectName);
  }

  @Post('record-types')
  createRecordType(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      objectName: string;
      name: string;
      developerName?: string;
      description?: string | null;
      allowedStageValues: string[];
      defaultStageValue?: string | null;
      isDefault?: boolean;
    },
  ) {
    return this.platformService.createRecordType(workspace.id, body);
  }

  // Analytics: Report Builder, Stage History & Subscriptions
  @Get('reports')
  listReports(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.analyticsService.listReports(workspace.id);
  }

  @Post('reports')
  createReport(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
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
  ) {
    return this.analyticsService.createReport(workspace.id, body);
  }

  @Get('reports/:id/run')
  runReport(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') reportId: string,
  ) {
    return this.analyticsService.runReport(workspace.id, reportId);
  }

  @Get('reports/:id/csv')
  async exportReportCsv(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('id') reportId: string,
    @Res() response: Response,
  ) {
    const csv = await this.analyticsService.exportReportCsv(
      workspace.id,
      reportId,
    );

    response.setHeader('Content-Type', 'text/csv');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="vigilant-report-${reportId.slice(0, 8)}.csv"`,
    );
    response.send(csv);
  }

  @Get('stage-history')
  listStageHistory(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Query('objectName') objectName?: string,
  ) {
    return this.analyticsService.listStageHistory(workspace.id, objectName);
  }

  @Get('stage-history/velocity')
  getStageVelocitySummary(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Query('objectName') objectName?: string,
  ) {
    return this.analyticsService.getStageVelocitySummary(
      workspace.id,
      objectName,
    );
  }

  @Post('stage-history')
  recordStageTransition(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      objectName: string;
      recordId: string;
      recordLabel: string;
      toStage: string;
    },
  ) {
    return this.analyticsService.recordStageTransition(workspace.id, body);
  }

  @Get('report-subscriptions')
  listReportSubscriptions(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.analyticsService.listReportSubscriptions(workspace.id);
  }

  @Post('report-subscriptions')
  createReportSubscription(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      reportId: string;
      recipientEmails: string[];
      cronExpression?: string;
    },
  ) {
    return this.analyticsService.createReportSubscription(workspace.id, body);
  }

  // Security & Multi-Currency
  @Get('currencies')
  listCurrencyRates(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.securityService.listCurrencyRates(workspace.id);
  }

  @Post('currencies')
  upsertCurrencyRate(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      currencyCode: string;
      rateToBase: number;
      isBaseCurrency?: boolean;
    },
  ) {
    return this.securityService.upsertCurrencyRate(workspace.id, body);
  }

  @Post('currencies/convert')
  convertCurrency(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: { amount: number; fromCurrency: string; toCurrency: string },
  ) {
    return this.securityService.convertWorkspaceCurrency(workspace.id, body);
  }

  @Get('role-hierarchy')
  listRoleHierarchy(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.securityService.listRoleHierarchy(workspace.id);
  }

  @Post('role-hierarchy')
  upsertRoleHierarchyNode(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: { roleId: string; roleLabel: string; parentRoleId?: string | null },
  ) {
    return this.securityService.upsertRoleHierarchyNode(workspace.id, body);
  }

  @Get('role-hierarchy/:roleId/effective')
  resolveEffectiveRoles(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Param('roleId') roleId: string,
    @Query('objectName') objectName?: string,
  ) {
    return this.securityService.resolveEffectiveRoleIds(
      workspace.id,
      roleId,
      objectName,
    );
  }

  @Get('sharing-rules')
  listSharingRules(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.securityService.listSharingRules(workspace.id);
  }

  @Post('sharing-rules')
  createSharingRule(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      name: string;
      objectName: string;
      sourceRoleId: string;
      targetRoleId: string;
      accessLevel?: 'READ' | 'READ_WRITE';
    },
  ) {
    return this.securityService.createSharingRule(workspace.id, body);
  }

  @Get('encryption-policies')
  listEncryptionPolicies(@AuthWorkspace() workspace: WorkspaceEntity) {
    return this.securityService.listEncryptionPolicies(workspace.id);
  }

  @Post('encryption-policies')
  createEncryptionPolicy(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body()
    body: {
      objectName: string;
      fieldName: string;
      maskMode?: 'LAST_4' | 'FULL_MASK';
    },
  ) {
    return this.securityService.createEncryptionPolicy(workspace.id, body);
  }

  @Post('encryption/test')
  testFieldEncryption(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Body() body: { plaintext: string; maskMode?: 'LAST_4' | 'FULL_MASK' },
  ) {
    const encrypted = this.securityService.encryptFieldValue(
      workspace.id,
      body.plaintext,
    );
    const decrypted = this.securityService.decryptFieldValue(
      workspace.id,
      encrypted,
    );
    const masked = this.securityService.maskSensitiveValue(
      body.plaintext,
      body.maskMode,
    );

    return { encrypted, decrypted, masked };
  }

  @Get('security-events')
  listSecurityEvents(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Query('severity') severity?: 'INFO' | 'WARNING' | 'CRITICAL',
  ) {
    return this.securityService.listSecurityEvents(workspace.id, severity);
  }

  @Post('security-events')
  logSecurityEvent(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUser({ allowUndefined: true }) user: UserEntity | undefined,
    @Body()
    body: {
      eventType: string;
      resourceName?: string | null;
      severity?: 'INFO' | 'WARNING' | 'CRITICAL';
      details?: Record<string, unknown>;
    },
  ) {
    return this.securityService.logSecurityEvent(workspace.id, {
      ...body,
      actorEmail: user?.email ?? null,
    });
  }
}
