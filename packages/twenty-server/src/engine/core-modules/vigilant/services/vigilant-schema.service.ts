import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { DataSource } from 'typeorm';

@Injectable()
export class VigilantSchemaService implements OnModuleInit {
  private readonly logger = new Logger(VigilantSchemaService.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureTables();
  }

  // Ensures Vigilant core tables exist idempotently without modifying frozen legacy migrations.
  async ensureTables(): Promise<void> {
    if (!this.dataSource?.isInitialized) {
      return;
    }

    const statements = [
      `CREATE TABLE IF NOT EXISTS core."vigilantLead" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "firstName" varchar NOT NULL,
        "lastName" varchar NOT NULL,
        "email" varchar,
        "phone" varchar,
        "companyName" varchar,
        "title" varchar,
        "source" varchar,
        "status" varchar NOT NULL DEFAULT 'NEW',
        "rating" varchar NOT NULL DEFAULT 'WARM',
        "score" integer NOT NULL DEFAULT 50,
        "currencyCode" varchar NOT NULL DEFAULT 'USD',
        "estimatedValue" double precision NOT NULL DEFAULT 0,
        "notes" text,
        "ownerMemberId" uuid,
        "convertedAt" timestamptz,
        "convertedCompanyId" uuid,
        "convertedPersonId" uuid,
        "convertedOpportunityId" uuid,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantProduct" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "name" varchar NOT NULL,
        "sku" varchar NOT NULL,
        "category" varchar,
        "description" text,
        "defaultUnitPrice" double precision NOT NULL DEFAULT 0,
        "currencyCode" varchar NOT NULL DEFAULT 'USD',
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantPriceBook" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "name" varchar NOT NULL,
        "description" text,
        "currencyCode" varchar NOT NULL DEFAULT 'USD',
        "isStandard" boolean NOT NULL DEFAULT false,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantPriceBookEntry" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "priceBookId" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "unitPrice" double precision NOT NULL DEFAULT 0,
        "currencyCode" varchar NOT NULL DEFAULT 'USD',
        "useStandardPrice" boolean NOT NULL DEFAULT false,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantQuote" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "quoteNumber" varchar NOT NULL,
        "name" varchar NOT NULL,
        "opportunityId" uuid,
        "companyId" uuid,
        "contactId" uuid,
        "priceBookId" uuid,
        "status" varchar NOT NULL DEFAULT 'DRAFT',
        "currencyCode" varchar NOT NULL DEFAULT 'USD',
        "discountPercent" double precision NOT NULL DEFAULT 0,
        "taxRatePercent" double precision NOT NULL DEFAULT 0,
        "subtotal" double precision NOT NULL DEFAULT 0,
        "discountAmount" double precision NOT NULL DEFAULT 0,
        "taxAmount" double precision NOT NULL DEFAULT 0,
        "grandTotal" double precision NOT NULL DEFAULT 0,
        "validUntil" varchar,
        "terms" text,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantQuoteLineItem" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "quoteId" uuid NOT NULL,
        "productId" uuid,
        "name" varchar NOT NULL,
        "description" text,
        "quantity" double precision NOT NULL DEFAULT 1,
        "unitPrice" double precision NOT NULL DEFAULT 0,
        "discountPercent" double precision NOT NULL DEFAULT 0,
        "lineTotal" double precision NOT NULL DEFAULT 0,
        "createdAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantForecastQuota" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "period" varchar NOT NULL,
        "ownerMemberId" varchar NOT NULL,
        "ownerName" varchar NOT NULL,
        "quotaAmount" double precision NOT NULL DEFAULT 0,
        "currencyCode" varchar NOT NULL DEFAULT 'USD',
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantForecastOverride" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "period" varchar NOT NULL,
        "ownerMemberId" varchar NOT NULL,
        "category" varchar NOT NULL,
        "adjustedAmount" double precision NOT NULL DEFAULT 0,
        "note" text,
        "updatedByMemberId" varchar,
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantSupportQueue" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "name" varchar NOT NULL,
        "email" varchar,
        "memberIds" jsonb NOT NULL DEFAULT '[]',
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantEscalationRule" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "name" varchar NOT NULL,
        "targetPriority" varchar NOT NULL,
        "maxOpenMinutes" integer NOT NULL DEFAULT 60,
        "escalateToPriority" varchar NOT NULL,
        "escalateToQueueId" uuid,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantEntitlement" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "name" varchar NOT NULL,
        "accountName" varchar,
        "firstResponseMinutes" integer NOT NULL DEFAULT 30,
        "resolutionMinutes" integer NOT NULL DEFAULT 480,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantSupportCase" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "caseNumber" varchar NOT NULL,
        "subject" varchar NOT NULL,
        "description" text,
        "status" varchar NOT NULL DEFAULT 'NEW',
        "priority" varchar NOT NULL DEFAULT 'MEDIUM',
        "origin" varchar NOT NULL DEFAULT 'WEB',
        "contactEmail" varchar,
        "queueId" uuid,
        "entitlementId" uuid,
        "ownerMemberId" uuid,
        "isEscalated" boolean NOT NULL DEFAULT false,
        "slaBreached" boolean NOT NULL DEFAULT false,
        "closedAt" timestamptz,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantCaseMilestone" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "caseId" uuid NOT NULL,
        "name" varchar NOT NULL,
        "targetAt" timestamptz NOT NULL,
        "completedAt" timestamptz,
        "isViolated" boolean NOT NULL DEFAULT false
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantKnowledgeArticle" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "title" varchar NOT NULL,
        "slug" varchar NOT NULL,
        "category" varchar NOT NULL DEFAULT 'General',
        "summary" text,
        "body" text NOT NULL,
        "status" varchar NOT NULL DEFAULT 'DRAFT',
        "viewCount" integer NOT NULL DEFAULT 0,
        "helpfulCount" integer NOT NULL DEFAULT 0,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantApprovalProcess" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "name" varchar NOT NULL,
        "targetObjectName" varchar NOT NULL,
        "entryCriteriaDescription" text,
        "minAmountThreshold" double precision,
        "approverIds" jsonb NOT NULL DEFAULT '[]',
        "requireAllApprovers" boolean NOT NULL DEFAULT true,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantApprovalRequest" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "processId" uuid NOT NULL,
        "targetObjectName" varchar NOT NULL,
        "targetRecordId" varchar NOT NULL,
        "targetRecordLabel" varchar NOT NULL,
        "submittedByMemberId" varchar,
        "currentStepIndex" integer NOT NULL DEFAULT 0,
        "currentApproverId" varchar,
        "status" varchar NOT NULL DEFAULT 'PENDING',
        "comments" text,
        "decidedAt" timestamptz,
        "createdAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantRecordType" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "objectName" varchar NOT NULL,
        "name" varchar NOT NULL,
        "developerName" varchar NOT NULL,
        "description" text,
        "allowedStageValues" jsonb NOT NULL DEFAULT '[]',
        "defaultStageValue" varchar,
        "isDefault" boolean NOT NULL DEFAULT false,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantReportDefinition" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "name" varchar NOT NULL,
        "reportType" varchar NOT NULL,
        "primaryObjectName" varchar NOT NULL,
        "selectedColumns" jsonb NOT NULL DEFAULT '[]',
        "groupByField" varchar,
        "aggregateOperation" varchar NOT NULL DEFAULT 'COUNT',
        "aggregateField" varchar,
        "filters" jsonb NOT NULL DEFAULT '[]',
        "chartType" varchar NOT NULL DEFAULT 'TABLE',
        "createdAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantStageHistory" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "objectName" varchar NOT NULL,
        "recordId" varchar NOT NULL,
        "recordLabel" varchar NOT NULL,
        "fromStage" varchar,
        "toStage" varchar NOT NULL,
        "enteredAt" timestamptz NOT NULL,
        "exitedAt" timestamptz,
        "durationHours" double precision
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantReportSubscription" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "reportId" uuid NOT NULL,
        "recipientEmails" jsonb NOT NULL DEFAULT '[]',
        "cronExpression" varchar NOT NULL DEFAULT '0 8 * * 1',
        "isActive" boolean NOT NULL DEFAULT true,
        "lastRunAt" timestamptz,
        "createdAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantCurrencyRate" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "currencyCode" varchar NOT NULL,
        "rateToBase" double precision NOT NULL DEFAULT 1,
        "isBaseCurrency" boolean NOT NULL DEFAULT false,
        "isActive" boolean NOT NULL DEFAULT true,
        "updatedAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantRoleHierarchyNode" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "roleId" varchar NOT NULL,
        "roleLabel" varchar NOT NULL,
        "parentRoleId" varchar
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantSharingRule" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "name" varchar NOT NULL,
        "objectName" varchar NOT NULL,
        "sourceRoleId" varchar NOT NULL,
        "targetRoleId" varchar NOT NULL,
        "accessLevel" varchar NOT NULL DEFAULT 'READ',
        "isActive" boolean NOT NULL DEFAULT true
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantSecurityEvent" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "eventType" varchar NOT NULL,
        "actorEmail" varchar,
        "resourceName" varchar,
        "severity" varchar NOT NULL DEFAULT 'INFO',
        "details" jsonb NOT NULL DEFAULT '{}',
        "createdAt" timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE TABLE IF NOT EXISTS core."vigilantEncryptionPolicy" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "workspaceId" uuid NOT NULL,
        "objectName" varchar NOT NULL,
        "fieldName" varchar NOT NULL,
        "algorithm" varchar NOT NULL DEFAULT 'AES-256-GCM',
        "maskMode" varchar NOT NULL DEFAULT 'LAST_4',
        "isActive" boolean NOT NULL DEFAULT true
      )`,
    ];

    try {
      for (const sql of statements) {
        await this.dataSource.query(sql);
      }
    } catch (error) {
      this.logger.warn(
        `Skipping Vigilant auto-schema setup: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
