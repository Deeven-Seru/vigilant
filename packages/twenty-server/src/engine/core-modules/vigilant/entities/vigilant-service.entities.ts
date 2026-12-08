import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import {
  type CasePriority,
  type CaseStatus,
  type KnowledgeArticleStatus,
} from 'twenty-shared/types';

@Entity({ name: 'vigilantSupportQueue', schema: 'core' })
@Index('IDX_VIGILANT_QUEUE_WORKSPACE', ['workspaceId'])
export class VigilantSupportQueueEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  name: string;

  @Column({ type: 'varchar', nullable: true })
  email: string | null;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  memberIds: string[];

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

@Entity({ name: 'vigilantEscalationRule', schema: 'core' })
@Index('IDX_VIGILANT_ESCALATION_WORKSPACE', ['workspaceId'])
export class VigilantEscalationRuleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  name: string;

  @Column({ type: 'varchar' })
  targetPriority: CasePriority;

  @Column({ type: 'integer', default: 60 })
  maxOpenMinutes: number;

  @Column({ type: 'varchar' })
  escalateToPriority: CasePriority;

  @Column({ type: 'uuid', nullable: true })
  escalateToQueueId: string | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

@Entity({ name: 'vigilantEntitlement', schema: 'core' })
@Index('IDX_VIGILANT_ENTITLEMENT_WORKSPACE', ['workspaceId'])
export class VigilantEntitlementEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  name: string;

  @Column({ type: 'varchar', nullable: true })
  accountName: string | null;

  @Column({ type: 'integer', default: 30 })
  firstResponseMinutes: number;

  @Column({ type: 'integer', default: 480 })
  resolutionMinutes: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

@Entity({ name: 'vigilantSupportCase', schema: 'core' })
@Index('IDX_VIGILANT_CASE_WORKSPACE', ['workspaceId'])
export class VigilantSupportCaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  caseNumber: string;

  @Column()
  subject: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', default: 'NEW' })
  status: CaseStatus;

  @Column({ type: 'varchar', default: 'MEDIUM' })
  priority: CasePriority;

  @Column({ type: 'varchar', default: 'WEB' })
  origin: string;

  @Column({ type: 'varchar', nullable: true })
  contactEmail: string | null;

  @Column({ type: 'uuid', nullable: true })
  queueId: string | null;

  @Column({ type: 'uuid', nullable: true })
  entitlementId: string | null;

  @Column({ type: 'uuid', nullable: true })
  ownerMemberId: string | null;

  @Column({ type: 'boolean', default: false })
  isEscalated: boolean;

  @Column({ type: 'boolean', default: false })
  slaBreached: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  closedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

@Entity({ name: 'vigilantCaseMilestone', schema: 'core' })
@Index('IDX_VIGILANT_MILESTONE_CASE', ['caseId'])
export class VigilantCaseMilestoneEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column({ type: 'uuid' })
  caseId: string;

  @Column()
  name: string;

  @Column({ type: 'timestamptz' })
  targetAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt: Date | null;

  @Column({ type: 'boolean', default: false })
  isViolated: boolean;
}

@Entity({ name: 'vigilantKnowledgeArticle', schema: 'core' })
@Index('IDX_VIGILANT_KB_WORKSPACE', ['workspaceId'])
export class VigilantKnowledgeArticleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  title: string;

  @Column()
  slug: string;

  @Column({ type: 'varchar', default: 'General' })
  category: string;

  @Column({ type: 'text', nullable: true })
  summary: string | null;

  @Column({ type: 'text' })
  body: string;

  @Column({ type: 'varchar', default: 'DRAFT' })
  status: KnowledgeArticleStatus;

  @Column({ type: 'integer', default: 0 })
  viewCount: number;

  @Column({ type: 'integer', default: 0 })
  helpfulCount: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
