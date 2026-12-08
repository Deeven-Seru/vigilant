import { vigilantApi } from '@/vigilant/api/vigilantApiClient';
import {
  StyledVigilantBadge,
  StyledVigilantCard,
  StyledVigilantError,
  StyledVigilantGrid,
  StyledVigilantInput,
  StyledVigilantRow,
  StyledVigilantSelect,
  StyledVigilantTable,
  VigilantPageShell,
} from '@/vigilant/components/VigilantPageShell';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useEffect, useState } from 'react';
import {
  type ReportDefinitionRecord,
  type ReportRunResult,
  type ReportSubscriptionRecord,
  type RollupAggregateOperation,
} from 'twenty-shared/types';
import { IconChartBar } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const VigilantReportsPage = () => {
  const { t } = useLingui();
  const [reports, setReports] = useState<ReportDefinitionRecord[]>([]);
  const [subscriptions, setSubscriptions] = useState<
    ReportSubscriptionRecord[]
  >([]);
  const [velocity, setVelocity] = useState<
    Array<{ stage: string; transitions: number; averageHours: number }>
  >([]);
  const [runResult, setRunResult] = useState<ReportRunResult | null>(null);
  const [name, setName] = useState('');
  const [primaryObjectName, setPrimaryObjectName] = useState('lead');
  const [groupByField, setGroupByField] = useState('status');
  const [aggregateOperation, setAggregateOperation] =
    useState<RollupAggregateOperation>('COUNT');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [reportList, subList, velocityList] = await Promise.all([
        vigilantApi.listReports(),
        vigilantApi.listReportSubscriptions(),
        vigilantApi.getStageVelocity(),
      ]);

      setReports(reportList);
      setSubscriptions(subList);
      setVelocity(velocityList);
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Failed to load reports`);
    }
  }, [t]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateReport = async () => {
    if (!name.trim()) {
      return;
    }

    await vigilantApi.createReport({
      name,
      reportType: primaryObjectName.toUpperCase(),
      primaryObjectName,
      selectedColumns: ['id', 'status', 'createdAt'],
      groupByField: groupByField || null,
      aggregateOperation,
    });
    setName('');
    await loadAll();
  };

  return (
    <VigilantPageShell title={t`Reports & Stage Analytics`} Icon={IconChartBar}>
      {error && <StyledVigilantError>{error}</StyledVigilantError>}
      <StyledVigilantGrid>
        <StyledVigilantCard>
          <strong>{t`Custom Report Builder`}</strong>
          <StyledVigilantRow>
            <StyledVigilantInput
              placeholder={t`Report name`}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <StyledVigilantSelect
              value={primaryObjectName}
              onChange={(event) => setPrimaryObjectName(event.target.value)}
            >
              <option value="lead">{t`Leads`}</option>
              <option value="quote">{t`Quotes`}</option>
              <option value="case">{t`Cases`}</option>
              <option value="opportunity">{t`Opportunities`}</option>
            </StyledVigilantSelect>
            <StyledVigilantInput
              placeholder={t`Group by field`}
              value={groupByField}
              onChange={(event) => setGroupByField(event.target.value)}
            />
            <StyledVigilantSelect
              value={aggregateOperation}
              onChange={(event) =>
                setAggregateOperation(
                  event.target.value as RollupAggregateOperation,
                )
              }
            >
              <option value="COUNT">{t`COUNT`}</option>
              <option value="SUM">{t`SUM`}</option>
              <option value="AVG">{t`AVG`}</option>
            </StyledVigilantSelect>
            <Button
              variant="solid"
              color="blue"
              onClick={() => void handleCreateReport()}
            >
              {t`Create Report`}
            </Button>
          </StyledVigilantRow>

          <StyledVigilantTable>
            <thead>
              <tr>
                <th>{t`Report`}</th>
                <th>{t`Object`}</th>
                <th>{t`Actions`}</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.id}>
                  <td>{report.name}</td>
                  <td>{report.primaryObjectName}</td>
                  <td>
                    <StyledVigilantRow>
                      <Button
                        size="sm"
                        onClick={() =>
                          void vigilantApi
                            .runReport(report.id)
                            .then(setRunResult)
                        }
                      >
                        {t`Run`}
                      </Button>
                      <StyledVigilantInput
                        placeholder={t`Subscribe email`}
                        value={recipientEmail}
                        onChange={(event) =>
                          setRecipientEmail(event.target.value)
                        }
                      />
                      <Button
                        size="sm"
                        onClick={() =>
                          recipientEmail.trim() &&
                          void vigilantApi
                            .createReportSubscription({
                              reportId: report.id,
                              recipientEmails: [recipientEmail.trim()],
                            })
                            .then(() => {
                              setRecipientEmail('');
                              return loadAll();
                            })
                        }
                      >
                        {t`Subscribe`}
                      </Button>
                    </StyledVigilantRow>
                  </td>
                </tr>
              ))}
            </tbody>
          </StyledVigilantTable>
        </StyledVigilantCard>

        <StyledVigilantCard>
          <strong>{t`Time-in-Stage Velocity`}</strong>
          <StyledVigilantTable>
            <thead>
              <tr>
                <th>{t`Stage`}</th>
                <th>{t`Transitions`}</th>
                <th>{t`Avg Hours`}</th>
              </tr>
            </thead>
            <tbody>
              {velocity.map((row) => (
                <tr key={row.stage}>
                  <td>{row.stage}</td>
                  <td>{row.transitions}</td>
                  <td>
                    <StyledVigilantBadge tone="accent">
                      {row.averageHours}h
                    </StyledVigilantBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </StyledVigilantTable>

          <strong>{t`Scheduled Subscriptions`}</strong>
          {subscriptions.map((sub) => (
            <div key={sub.id}>
              {sub.reportName ?? sub.reportId} →{' '}
              {sub.recipientEmails.join(', ')} ({sub.cronExpression})
            </div>
          ))}
        </StyledVigilantCard>
      </StyledVigilantGrid>

      {runResult && (
        <StyledVigilantCard>
          <strong>
            {t`Report Output`} ({runResult.totalRows} {t`rows`})
          </strong>
          <StyledVigilantRow>
            {runResult.groups.map((group) => (
              <StyledVigilantBadge key={group.key} tone="accent">
                {group.key}: {group.aggregateValue} ({group.count})
              </StyledVigilantBadge>
            ))}
          </StyledVigilantRow>
        </StyledVigilantCard>
      )}
    </VigilantPageShell>
  );
};
