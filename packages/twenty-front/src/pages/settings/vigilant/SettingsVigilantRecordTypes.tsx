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
import { type RecordTypeRecord } from 'twenty-shared/types';
import { IconListDetails } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const SettingsVigilantRecordTypes = () => {
  const { t } = useLingui();
  const [recordTypes, setRecordTypes] = useState<RecordTypeRecord[]>([]);
  const [objectName, setObjectName] = useState('opportunity');
  const [name, setName] = useState('');
  const [stages, setStages] = useState('NEW,QUALIFIED,PROPOSAL,CLOSED_WON');
  const [error, setError] = useState<string | null>(null);

  const loadRecordTypes = useCallback(async () => {
    try {
      setError(null);
      setRecordTypes(await vigilantApi.listRecordTypes());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t`Failed to load record types`,
      );
    }
  }, [t]);

  useEffect(() => {
    void loadRecordTypes();
  }, [loadRecordTypes]);

  const handleCreate = async () => {
    if (!name.trim()) {
      return;
    }

    await vigilantApi.createRecordType({
      objectName,
      name,
      allowedStageValues: stages
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    });
    setName('');
    await loadRecordTypes();
  };

  return (
    <VigilantPageShell title={t`Record Types`} Icon={IconListDetails}>
      {error && <StyledVigilantError>{error}</StyledVigilantError>}
      <StyledVigilantCard>
        <strong>{t`New Record Type`}</strong>
        <StyledVigilantRow>
          <StyledVigilantInput
            placeholder={t`Object name`}
            value={objectName}
            onChange={(event) => setObjectName(event.target.value)}
          />
          <StyledVigilantInput
            placeholder={t`Record type name (e.g. Enterprise Deal)`}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <StyledVigilantInput
            placeholder={t`Allowed stages (comma-separated)`}
            value={stages}
            onChange={(event) => setStages(event.target.value)}
          />
          <Button
            variant="solid"
            color="blue"
            onClick={() => void handleCreate()}
          >
            {t`Create Record Type`}
          </Button>
        </StyledVigilantRow>
      </StyledVigilantCard>

      <StyledVigilantCard>
        <StyledVigilantTable>
          <thead>
            <tr>
              <th>{t`Object`}</th>
              <th>{t`Name`}</th>
              <th>{t`Allowed Stages`}</th>
              <th>{t`Default`}</th>
            </tr>
          </thead>
          <tbody>
            {recordTypes.map((rt) => (
              <tr key={rt.id}>
                <td>{rt.objectName}</td>
                <td>{rt.name}</td>
                <td>{rt.allowedStageValues.join(', ')}</td>
                <td>
                  {rt.isDefault ? (
                    <StyledVigilantBadge tone="accent">
                      {t`Default`}
                    </StyledVigilantBadge>
                  ) : (
                    '—'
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
