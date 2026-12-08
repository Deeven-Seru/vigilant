import { vigilantApi } from '@/vigilant/api/vigilantApiClient';
import {
  StyledVigilantBadge,
  StyledVigilantCard,
  StyledVigilantError,
  StyledVigilantInput,
  StyledVigilantRow,
  StyledVigilantTable,
  VigilantPageShell,
} from '@/vigilant/components/VigilantPageShell';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useEffect, useState } from 'react';
import { type ForecastOwnerSummary } from 'twenty-shared/types';
import { IconChartLine } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const VigilantForecastingPage = () => {
  const { t } = useLingui();
  const [period, setPeriod] = useState('2026-Q4');
  const [summaries, setSummaries] = useState<ForecastOwnerSummary[]>([]);
  const [ownerMemberId, setOwnerMemberId] = useState('team');
  const [ownerName, setOwnerName] = useState('Sales Team');
  const [quotaAmount, setQuotaAmount] = useState('100000');
  const [overrideAmount, setOverrideAmount] = useState('85000');
  const [error, setError] = useState<string | null>(null);

  const loadForecast = useCallback(async () => {
    try {
      setError(null);
      setSummaries(await vigilantApi.getForecastSummary(period));
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Failed to load forecast`);
    }
  }, [period, t]);

  useEffect(() => {
    void loadForecast();
  }, [loadForecast]);

  const handleSaveQuota = async () => {
    await vigilantApi.upsertForecastQuota({
      period,
      ownerMemberId,
      ownerName,
      quotaAmount: Number(quotaAmount) || 0,
    });
    await loadForecast();
  };

  const handleSaveOverride = async () => {
    await vigilantApi.upsertForecastOverride({
      period,
      ownerMemberId,
      category: 'COMMIT',
      adjustedAmount: Number(overrideAmount) || 0,
      note: 'Manager forecast adjustment',
    });
    await loadForecast();
  };

  return (
    <VigilantPageShell title={t`Pipeline Forecasting`} Icon={IconChartLine}>
      {error && <StyledVigilantError>{error}</StyledVigilantError>}
      <StyledVigilantCard>
        <strong>{t`Quota & Commit Override`}</strong>
        <StyledVigilantRow>
          <StyledVigilantInput
            placeholder={t`Period (e.g. 2026-Q4)`}
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
          />
          <StyledVigilantInput
            placeholder={t`Owner ID`}
            value={ownerMemberId}
            onChange={(event) => setOwnerMemberId(event.target.value)}
          />
          <StyledVigilantInput
            placeholder={t`Owner Name`}
            value={ownerName}
            onChange={(event) => setOwnerName(event.target.value)}
          />
          <StyledVigilantInput
            type="number"
            placeholder={t`Quota`}
            value={quotaAmount}
            onChange={(event) => setQuotaAmount(event.target.value)}
          />
          <Button
            variant="solid"
            color="blue"
            onClick={() => void handleSaveQuota()}
          >
            {t`Set Quota`}
          </Button>
          <StyledVigilantInput
            type="number"
            placeholder={t`Commit Override`}
            value={overrideAmount}
            onChange={(event) => setOverrideAmount(event.target.value)}
          />
          <Button size="sm" onClick={() => void handleSaveOverride()}>
            {t`Apply Commit Override`}
          </Button>
        </StyledVigilantRow>
      </StyledVigilantCard>

      <StyledVigilantCard>
        <StyledVigilantTable>
          <thead>
            <tr>
              <th>{t`Owner`}</th>
              <th>{t`Quota`}</th>
              <th>{t`Pipeline`}</th>
              <th>{t`Best Case`}</th>
              <th>{t`Commit`}</th>
              <th>{t`Closed Won`}</th>
              <th>{t`Effective Commit`}</th>
              <th>{t`Attainment`}</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map((item) => (
              <tr key={item.ownerMemberId}>
                <td>{item.ownerName}</td>
                <td>{item.quotaAmount.toLocaleString()}</td>
                <td>{item.pipelineAmount.toLocaleString()}</td>
                <td>{item.bestCaseAmount.toLocaleString()}</td>
                <td>{item.commitAmount.toLocaleString()}</td>
                <td>{item.closedAmount.toLocaleString()}</td>
                <td>{item.effectiveCommitAmount.toLocaleString()}</td>
                <td>
                  <StyledVigilantBadge tone="accent">
                    {item.attainmentPercent}%
                  </StyledVigilantBadge>
                </td>
              </tr>
            ))}
          </tbody>
        </StyledVigilantTable>
      </StyledVigilantCard>
    </VigilantPageShell>
  );
};
