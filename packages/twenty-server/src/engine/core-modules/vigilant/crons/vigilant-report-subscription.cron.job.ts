import { Injectable, Logger } from '@nestjs/common';

import { CronExpressionParser } from 'cron-parser';

import { SentryCronMonitor } from 'src/engine/core-modules/cron/sentry-cron-monitor.decorator';
import { EmailService } from 'src/engine/core-modules/email/email.service';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { VigilantAnalyticsService } from 'src/engine/core-modules/vigilant/services/vigilant-analytics.service';

export const VIGILANT_REPORT_SUBSCRIPTION_CRON_PATTERN = '*/15 * * * *';

@Injectable()
@Processor(MessageQueue.cronQueue)
export class VigilantReportSubscriptionCronJob {
  private readonly logger = new Logger(VigilantReportSubscriptionCronJob.name);

  constructor(
    private readonly analyticsService: VigilantAnalyticsService,
    private readonly emailService: EmailService,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  @Process(VigilantReportSubscriptionCronJob.name)
  @SentryCronMonitor(
    VigilantReportSubscriptionCronJob.name,
    VIGILANT_REPORT_SUBSCRIPTION_CRON_PATTERN,
  )
  async handle(): Promise<void> {
    const subscriptions =
      await this.analyticsService.listActiveSubscriptionsForCron();
    const now = new Date();

    for (const subscription of subscriptions) {
      if (
        !this.isSubscriptionDue(
          subscription.cronExpression,
          subscription.lastRunAt,
          now,
        )
      ) {
        continue;
      }

      if (subscription.recipientEmails.length === 0) {
        continue;
      }

      try {
        const [result, csv] = await Promise.all([
          this.analyticsService.runReport(
            subscription.workspaceId,
            subscription.reportId,
          ),
          this.analyticsService.exportReportCsv(
            subscription.workspaceId,
            subscription.reportId,
          ),
        ]);

        const fromAddress = `${this.twentyConfigService.get('EMAIL_FROM_NAME')} <${this.twentyConfigService.get('EMAIL_FROM_ADDRESS')}>`;

        await this.emailService.send({
          from: fromAddress,
          to: subscription.recipientEmails,
          subject: `Vigilant Scheduled Report (${result.totalRows} rows)`,
          text: `Your scheduled Vigilant CRM report completed with ${result.totalRows} total rows.\n\n${csv}`,
          attachments: [
            {
              filename: `vigilant-report-${subscription.reportId.slice(0, 8)}.csv`,
              content: csv,
              contentType: 'text/csv',
            },
          ],
        });

        await this.analyticsService.markSubscriptionRun(subscription.id);
      } catch (error) {
        this.logger.warn(
          `Failed report subscription ${subscription.id}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }

  private isSubscriptionDue(
    cronExpression: string,
    lastRunAt: Date | null,
    now: Date,
  ): boolean {
    try {
      const interval = CronExpressionParser.parse(cronExpression, {
        currentDate: now,
      });
      const prevRun = interval.prev().toDate();

      return !lastRunAt || lastRunAt.getTime() < prevRun.getTime();
    } catch {
      return false;
    }
  }
}
