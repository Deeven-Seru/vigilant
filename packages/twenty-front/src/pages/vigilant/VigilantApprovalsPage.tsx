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
  type ApprovalProcessRecord,
  type ApprovalRequestRecord,
} from 'twenty-shared/types';
import { IconChecks } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const VigilantApprovalsPage = () => {
  const { t } = useLingui();
  const [processes, setProcesses] = useState<ApprovalProcessRecord[]>([]);
  const [requests, setRequests] = useState<ApprovalRequestRecord[]>([]);
  const [processName, setProcessName] = useState('');
  const [targetObjectName, setTargetObjectName] = useState('quote');
  const [minThreshold, setMinThreshold] = useState('1000');
  const [selectedProcessId, setSelectedProcessId] = useState('');
  const [recordLabel, setRecordLabel] = useState('');
  const [recordAmount, setRecordAmount] = useState('2500');
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [procList, reqList] = await Promise.all([
        vigilantApi.listApprovalProcesses(),
        vigilantApi.listApprovalRequests(),
      ]);

      setProcesses(procList);
      setRequests(reqList);
      if (!selectedProcessId && procList[0]) {
        setSelectedProcessId(procList[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t`Failed to load approvals`,
      );
    }
  }, [selectedProcessId, t]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateProcess = async () => {
    if (!processName.trim()) {
      return;
    }

    const created = await vigilantApi.createApprovalProcess({
      name: processName,
      targetObjectName,
      minAmountThreshold: Number(minThreshold) || null,
      approverIds: ['sales-manager', 'vp-finance'],
      requireAllApprovers: true,
    });

    setProcessName('');
    setSelectedProcessId(created.id);
    await loadAll();
  };

  const handleSubmitRequest = async () => {
    if (!selectedProcessId || !recordLabel.trim()) {
      return;
    }

    try {
      setError(null);
      await vigilantApi.submitApprovalRequest({
        processId: selectedProcessId,
        targetRecordId: `rec-${Date.now()}`,
        targetRecordLabel: recordLabel,
        recordAmount: Number(recordAmount) || 0,
      });
      setRecordLabel('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Submission failed`);
    }
  };

  return (
    <VigilantPageShell title={t`Approval Processes`} Icon={IconChecks}>
      {error && <StyledVigilantError>{error}</StyledVigilantError>}
      <StyledVigilantGrid>
        <StyledVigilantCard>
          <strong>{t`New Approval Process`}</strong>
          <StyledVigilantRow>
            <StyledVigilantInput
              placeholder={t`Process name`}
              value={processName}
              onChange={(event) => setProcessName(event.target.value)}
            />
            <StyledVigilantInput
              placeholder={t`Target object (e.g. quote)`}
              value={targetObjectName}
              onChange={(event) => setTargetObjectName(event.target.value)}
            />
            <StyledVigilantInput
              type="number"
              placeholder={t`Min threshold`}
              value={minThreshold}
              onChange={(event) => setMinThreshold(event.target.value)}
            />
            <Button
              variant="solid"
              color="blue"
              onClick={() => void handleCreateProcess()}
            >
              {t`Create Process`}
            </Button>
          </StyledVigilantRow>
        </StyledVigilantCard>

        <StyledVigilantCard>
          <strong>{t`Submit Record for Approval`}</strong>
          <StyledVigilantRow>
            <StyledVigilantSelect
              value={selectedProcessId}
              onChange={(event) => setSelectedProcessId(event.target.value)}
            >
              <option value="">{t`Select process`}</option>
              {processes.map((proc) => (
                <option key={proc.id} value={proc.id}>
                  {proc.name} ({proc.targetObjectName})
                </option>
              ))}
            </StyledVigilantSelect>
            <StyledVigilantInput
              placeholder={t`Record label (e.g. Q-1001)`}
              value={recordLabel}
              onChange={(event) => setRecordLabel(event.target.value)}
            />
            <StyledVigilantInput
              type="number"
              placeholder={t`Amount`}
              value={recordAmount}
              onChange={(event) => setRecordAmount(event.target.value)}
            />
            <Button
              variant="solid"
              color="blue"
              onClick={() => void handleSubmitRequest()}
            >
              {t`Submit`}
            </Button>
          </StyledVigilantRow>
        </StyledVigilantCard>
      </StyledVigilantGrid>

      <StyledVigilantCard>
        <StyledVigilantTable>
          <thead>
            <tr>
              <th>{t`Record`}</th>
              <th>{t`Process`}</th>
              <th>{t`Step`}</th>
              <th>{t`Status`}</th>
              <th>{t`Decisions`}</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id}>
                <td>{request.targetRecordLabel}</td>
                <td>{request.processName ?? request.processId}</td>
                <td>
                  Step {request.currentStepIndex + 1} (
                  {request.currentApproverId ?? '—'})
                </td>
                <td>
                  <StyledVigilantBadge
                    tone={
                      request.status === 'APPROVED'
                        ? 'accent'
                        : request.status === 'REJECTED'
                          ? 'danger'
                          : 'neutral'
                    }
                  >
                    {request.status}
                  </StyledVigilantBadge>
                </td>
                <td>
                  {request.status === 'PENDING' && (
                    <StyledVigilantRow>
                      <Button
                        size="sm"
                        onClick={() =>
                          void vigilantApi
                            .decideApprovalRequest(request.id, 'APPROVE')
                            .then(loadAll)
                        }
                      >
                        {t`Approve`}
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          void vigilantApi
                            .decideApprovalRequest(request.id, 'REJECT')
                            .then(loadAll)
                        }
                      >
                        {t`Reject`}
                      </Button>
                    </StyledVigilantRow>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </StyledVigilantTable>
      </StyledVigilantCard>
    </VigilantPageShell>
  );
};
