import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TokenModule } from 'src/engine/core-modules/auth/token/token.module';
import { EmailModule } from 'src/engine/core-modules/email/email.module';
import { VigilantEnterpriseController } from 'src/engine/core-modules/vigilant/controllers/vigilant-enterprise.controller';
import { VigilantSalesController } from 'src/engine/core-modules/vigilant/controllers/vigilant-sales.controller';
import { VigilantReportSubscriptionCronJob } from 'src/engine/core-modules/vigilant/crons/vigilant-report-subscription.cron.job';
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
  VigilantForecastOverrideEntity,
  VigilantForecastQuotaEntity,
  VigilantLeadEntity,
  VigilantPriceBookEntity,
  VigilantPriceBookEntryEntity,
  VigilantProductEntity,
  VigilantQuoteEntity,
  VigilantQuoteLineItemEntity,
} from 'src/engine/core-modules/vigilant/entities/vigilant-sales.entities';
import {
  VigilantCaseMilestoneEntity,
  VigilantEntitlementEntity,
  VigilantEscalationRuleEntity,
  VigilantKnowledgeArticleEntity,
  VigilantSupportCaseEntity,
  VigilantSupportQueueEntity,
} from 'src/engine/core-modules/vigilant/entities/vigilant-service.entities';
import { VigilantAnalyticsService } from 'src/engine/core-modules/vigilant/services/vigilant-analytics.service';
import { VigilantPlatformService } from 'src/engine/core-modules/vigilant/services/vigilant-platform.service';
import { VigilantSalesService } from 'src/engine/core-modules/vigilant/services/vigilant-sales.service';
import { VigilantSchemaService } from 'src/engine/core-modules/vigilant/services/vigilant-schema.service';
import { VigilantSecurityService } from 'src/engine/core-modules/vigilant/services/vigilant-security.service';
import { VigilantServiceDeskService } from 'src/engine/core-modules/vigilant/services/vigilant-service.service';
import { WorkspaceCacheStorageModule } from 'src/engine/workspace-cache-storage/workspace-cache-storage.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      VigilantLeadEntity,
      VigilantProductEntity,
      VigilantPriceBookEntity,
      VigilantPriceBookEntryEntity,
      VigilantQuoteEntity,
      VigilantQuoteLineItemEntity,
      VigilantForecastQuotaEntity,
      VigilantForecastOverrideEntity,
      VigilantSupportQueueEntity,
      VigilantEscalationRuleEntity,
      VigilantEntitlementEntity,
      VigilantSupportCaseEntity,
      VigilantCaseMilestoneEntity,
      VigilantKnowledgeArticleEntity,
      VigilantApprovalProcessEntity,
      VigilantApprovalRequestEntity,
      VigilantRecordTypeEntity,
      VigilantReportDefinitionEntity,
      VigilantStageHistoryEntity,
      VigilantReportSubscriptionEntity,
      VigilantCurrencyRateEntity,
      VigilantRoleHierarchyNodeEntity,
      VigilantSharingRuleEntity,
      VigilantSecurityEventEntity,
      VigilantEncryptionPolicyEntity,
    ]),
    TokenModule,
    WorkspaceCacheStorageModule,
    EmailModule,
  ],
  controllers: [VigilantSalesController, VigilantEnterpriseController],
  providers: [
    VigilantSchemaService,
    VigilantSalesService,
    VigilantServiceDeskService,
    VigilantPlatformService,
    VigilantAnalyticsService,
    VigilantSecurityService,
    VigilantReportSubscriptionCronJob,
  ],
  exports: [
    VigilantSalesService,
    VigilantServiceDeskService,
    VigilantPlatformService,
    VigilantAnalyticsService,
    VigilantSecurityService,
  ],
})
export class VigilantModule {}
