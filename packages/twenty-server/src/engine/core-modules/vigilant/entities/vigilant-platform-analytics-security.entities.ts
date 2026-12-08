import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import {
  type ApprovalStatus,
  type ReportFilterRule,
  type RollupAggregateOperation,
} from 'twenty-shared/types';

@Entity({ name: 'vigilantApprovalProcess', schema: 'core' })
@Index('IDX_VIGILANT_APPROVAL_PROCESS_WORKSPACE', ['workspaceId'])
export class VigilantApprovalProcessEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  name: string;

  @Column()
  targetObjectName: string;

  @Column({ type: 'text', nullable: true })
  entryCriteriaDescription: string | null;

  @Column({ type: 'double precision', nullable: true })
  minAmountThreshold: number | null;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  approverIds: string[];

  @Column({ type: 'boolean', default: true })
  requireAllApprovers: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

@Entity({ name: 'vigilantApprovalRequest', schema: 'core' })
@Index('IDX_VIGILANT_APPROVAL_REQUEST_WORKSPACE', ['workspaceId'])
export class VigilantApprovalRequestEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column({ type: 'uuid' })
  processId: string;

  @Column()
  targetObjectName: string;

  @Column()
  targetRecordId: string;

  @Column()
  targetRecordLabel: string;

  @Column({ type: 'varchar', nullable: true })
  submittedByMemberId: string | null;

  @Column({ type: 'integer', default: 0 })
  currentStepIndex: number;

  @Column({ type: 'varchar', nullable: true })
  currentApproverId: string | null;

  @Column({ type: 'varchar', default: 'PENDING' })
  status: ApprovalStatus;

  @Column({ type: 'text', nullable: true })
  comments: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  decidedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

@Entity({ name: 'vigilantRecordType', schema: 'core' })
@Index('IDX_VIGILANT_RECORD_TYPE_WORKSPACE', ['workspaceId'])
export class VigilantRecordTypeEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  objectName: string;

  @Column()
  name: string;

  @Column()
  developerName: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  allowedStageValues: string[];

  @Column({ type: 'varchar', nullable: true })
  defaultStageValue: string | null;

  @Column({ type: 'boolean', default: false })
  isDefault: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

@Entity({ name: 'vigilantReportDefinition', schema: 'core' })
@Index('IDX_VIGILANT_REPORT_WORKSPACE', ['workspaceId'])
export class VigilantReportDefinitionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  name: string;

  @Column()
  reportType: string;

  @Column()
  primaryObjectName: string;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  selectedColumns: string[];

  @Column({ type: 'varchar', nullable: true })
  groupByField: string | null;

  @Column({ type: 'varchar', default: 'COUNT' })
  aggregateOperation: RollupAggregateOperation;

  @Column({ type: 'varchar', nullable: true })
  aggregateField: string | null;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  filters: ReportFilterRule[];

  @Column({ type: 'varchar', default: 'TABLE' })
  chartType: 'TABLE' | 'BAR' | 'PIE';

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

@Entity({ name: 'vigilantStageHistory', schema: 'core' })
@Index('IDX_VIGILANT_STAGE_HISTORY_WORKSPACE', ['workspaceId'])
export class VigilantStageHistoryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  objectName: string;

  @Column()
  recordId: string;

  @Column()
  recordLabel: string;

  @Column({ type: 'varchar', nullable: true })
  fromStage: string | null;

  @Column()
  toStage: string;

  @Column({ type: 'timestamptz' })
  enteredAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  exitedAt: Date | null;

  @Column({ type: 'double precision', nullable: true })
  durationHours: number | null;
}

@Entity({ name: 'vigilantReportSubscription', schema: 'core' })
@Index('IDX_VIGILANT_REPORT_SUB_WORKSPACE', ['workspaceId'])
export class VigilantReportSubscriptionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column({ type: 'uuid' })
  reportId: string;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  recipientEmails: string[];

  @Column({ type: 'varchar', default: '0 8 * * 1' })
  cronExpression: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  lastRunAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

@Entity({ name: 'vigilantCurrencyRate', schema: 'core' })
@Index('IDX_VIGILANT_CURRENCY_WORKSPACE', ['workspaceId'])
export class VigilantCurrencyRateEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column({ type: 'varchar' })
  currencyCode: string;

  @Column({ type: 'double precision', default: 1 })
  rateToBase: number;

  @Column({ type: 'boolean', default: false })
  isBaseCurrency: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

@Entity({ name: 'vigilantRoleHierarchyNode', schema: 'core' })
@Index('IDX_VIGILANT_ROLE_HIERARCHY_WORKSPACE', ['workspaceId'])
export class VigilantRoleHierarchyNodeEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  roleId: string;

  @Column()
  roleLabel: string;

  @Column({ type: 'varchar', nullable: true })
  parentRoleId: string | null;
}

@Entity({ name: 'vigilantSharingRule', schema: 'core' })
@Index('IDX_VIGILANT_SHARING_RULE_WORKSPACE', ['workspaceId'])
export class VigilantSharingRuleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  name: string;

  @Column()
  objectName: string;

  @Column()
  sourceRoleId: string;

  @Column()
  targetRoleId: string;

  @Column({ type: 'varchar', default: 'READ' })
  accessLevel: 'READ' | 'READ_WRITE';

  @Column({ type: 'boolean', default: true })
  isActive: boolean;
}

@Entity({ name: 'vigilantSecurityEvent', schema: 'core' })
@Index('IDX_VIGILANT_SECURITY_EVENT_WORKSPACE', ['workspaceId'])
export class VigilantSecurityEventEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  eventType: string;

  @Column({ type: 'varchar', nullable: true })
  actorEmail: string | null;

  @Column({ type: 'varchar', nullable: true })
  resourceName: string | null;

  @Column({ type: 'varchar', default: 'INFO' })
  severity: 'INFO' | 'WARNING' | 'CRITICAL';

  @Column({ type: 'jsonb', default: () => "'{}'" })
  details: Record<string, unknown>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

@Entity({ name: 'vigilantEncryptionPolicy', schema: 'core' })
@Index('IDX_VIGILANT_ENCRYPTION_POLICY_WORKSPACE', ['workspaceId'])
export class VigilantEncryptionPolicyEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  objectName: string;

  @Column()
  fieldName: string;

  @Column({ type: 'varchar', default: 'AES-256-GCM' })
  algorithm: 'AES-256-GCM';

  @Column({ type: 'varchar', default: 'LAST_4' })
  maskMode: 'LAST_4' | 'FULL_MASK';

  @Column({ type: 'boolean', default: true })
  isActive: boolean;
}
