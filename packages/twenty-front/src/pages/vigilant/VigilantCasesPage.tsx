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
  type CasePriority,
  type CaseStatus,
  type EntitlementRecord,
  type SupportCaseRecord,
  type SupportQueueRecord,
} from 'twenty-shared/types';
import { IconInbox } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const VigilantCasesPage = () => {
  const { t } = useLingui();
  const [cases, setCases] = useState<SupportCaseRecord[]>([]);
  const [queues, setQueues] = useState<SupportQueueRecord[]>([]);
  const [entitlements, setEntitlements] = useState<EntitlementRecord[]>([]);
  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState<CasePriority>('HIGH');
  const [queueId, setQueueId] = useState('');
  const [entitlementId, setEntitlementId] = useState('');
  const [queueName, setQueueName] = useState('');
  const [entitlementName, setEntitlementName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [caseList, queueList, entitlementList] = await Promise.all([
        vigilantApi.listCases(),
        vigilantApi.listQueues(),
        vigilantApi.listEntitlements(),
      ]);

      setCases(caseList);
      setQueues(queueList);
      setEntitlements(entitlementList);
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Failed to load cases`);
    }
  }, [t]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateCase = async () => {
    if (!subject.trim()) {
      return;
    }

    await vigilantApi.createCase({
      subject,
      priority,
      queueId: queueId || null,
      entitlementId: entitlementId || null,
    });
    setSubject('');
    await loadAll();
  };

  return (
    <VigilantPageShell
      title={t`Service Cases & SLAs`}
      Icon={IconInbox}
      actions={
        <Button
          size="sm"
          onClick={() => void vigilantApi.evaluateEscalations().then(loadAll)}
        >
          {t`Run Escalation Rules`}
        </Button>
      }
    >
      {error && <StyledVigilantError>{error}</StyledVigilantError>}
      <StyledVigilantGrid>
        <StyledVigilantCard>
          <strong>{t`New Support Case`}</strong>
          <StyledVigilantRow>
            <StyledVigilantInput
              placeholder={t`Case subject`}
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            />
            <StyledVigilantSelect
              value={priority}
              onChange={(event) =>
                setPriority(event.target.value as CasePriority)
              }
            >
              <option value="LOW">{t`Low`}</option>
              <option value="MEDIUM">{t`Medium`}</option>
              <option value="HIGH">{t`High`}</option>
              <option value="CRITICAL">{t`Critical`}</option>
            </StyledVigilantSelect>
            <StyledVigilantSelect
              value={queueId}
              onChange={(event) => setQueueId(event.target.value)}
            >
              <option value="">{t`No queue`}</option>
              {queues.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.name}
                </option>
              ))}
            </StyledVigilantSelect>
            <StyledVigilantSelect
              value={entitlementId}
              onChange={(event) => setEntitlementId(event.target.value)}
            >
              <option value="">{t`No SLA entitlement`}</option>
              {entitlements.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </StyledVigilantSelect>
            <Button
              variant="solid"
              color="blue"
              onClick={() => void handleCreateCase()}
            >
              {t`Open Case`}
            </Button>
          </StyledVigilantRow>
        </StyledVigilantCard>

        <StyledVigilantCard>
          <strong>{t`Queues & SLA Entitlements`}</strong>
          <StyledVigilantRow>
            <StyledVigilantInput
              placeholder={t`Queue name`}
              value={queueName}
              onChange={(event) => setQueueName(event.target.value)}
            />
            <Button
              size="sm"
              onClick={() =>
                queueName.trim() &&
                void vigilantApi.createQueue({ name: queueName }).then(() => {
                  setQueueName('');
                  return loadAll();
                })
              }
            >
              {t`Add Queue`}
            </Button>
          </StyledVigilantRow>
          <StyledVigilantRow>
            <StyledVigilantInput
              placeholder={t`SLA entitlement name`}
              value={entitlementName}
              onChange={(event) => setEntitlementName(event.target.value)}
            />
            <Button
              size="sm"
              onClick={() =>
                entitlementName.trim() &&
                void vigilantApi
                  .createEntitlement({
                    name: entitlementName,
                    firstResponseMinutes: 30,
                    resolutionMinutes: 480,
                  })
                  .then(() => {
                    setEntitlementName('');
                    return loadAll();
                  })
              }
            >
              {t`Add Gold SLA`}
            </Button>
          </StyledVigilantRow>
        </StyledVigilantCard>
      </StyledVigilantGrid>

      <StyledVigilantCard>
        <StyledVigilantTable>
          <thead>
            <tr>
              <th>{t`Case #`}</th>
              <th>{t`Subject`}</th>
              <th>{t`Priority`}</th>
              <th>{t`Status`}</th>
              <th>{t`SLA Milestones`}</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((supportCase) => (
              <tr key={supportCase.id}>
                <td>{supportCase.caseNumber}</td>
                <td>{supportCase.subject}</td>
                <td>
                  <StyledVigilantBadge
                    tone={
                      supportCase.priority === 'CRITICAL' ||
                      supportCase.isEscalated
                        ? 'danger'
                        : 'neutral'
                    }
                  >
                    {supportCase.priority}
                  </StyledVigilantBadge>
                </td>
                <td>
                  <StyledVigilantSelect
                    value={supportCase.status}
                    onChange={(event) =>
                      void vigilantApi
                        .updateCaseStatus(
                          supportCase.id,
                          event.target.value as CaseStatus,
                        )
                        .then(loadAll)
                    }
                  >
                    <option value="NEW">{t`New`}</option>
                    <option value="WORKING">{t`Working`}</option>
                    <option value="WAITING_ON_CUSTOMER">{t`Waiting`}</option>
                    <option value="ESCALATED">{t`Escalated`}</option>
                    <option value="CLOSED">{t`Closed`}</option>
                  </StyledVigilantSelect>
                </td>
                <td>
                  <StyledVigilantRow>
                    {supportCase.milestones.map((milestone) => (
                      <Button
                        key={milestone.id}
                        size="sm"
                        disabled={Boolean(milestone.completedAt)}
                        onClick={() =>
                          void vigilantApi
                            .completeMilestone(milestone.id)
                            .then(loadAll)
                        }
                      >
                        {milestone.name}{' '}
                        {milestone.completedAt ? '✓' : t`Complete`}
                      </Button>
                    ))}
                  </StyledVigilantRow>
                </td>
              </tr>
            ))}
          </tbody>
        </StyledVigilantTable>
      </StyledVigilantCard>
    </VigilantPageShell>
  );
};
