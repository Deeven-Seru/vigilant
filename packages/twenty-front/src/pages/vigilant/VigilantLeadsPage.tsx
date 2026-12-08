import { vigilantApi } from '@/vigilant/api/vigilantApiClient';
import {
  StyledVigilantBadge,
  StyledVigilantCard,
  StyledVigilantError,
  StyledVigilantInput,
  StyledVigilantRow,
  StyledVigilantSelect,
  StyledVigilantTable,
  VigilantPageShell,
} from '@/vigilant/components/VigilantPageShell';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useEffect, useState } from 'react';
import { type LeadRecord, type LeadStatus } from 'twenty-shared/types';
import { IconTarget } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const VigilantLeadsPage = () => {
  const { t } = useLingui();
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [title, setTitle] = useState('');
  const [estimatedValue, setEstimatedValue] = useState('15000');
  const [error, setError] = useState<string | null>(null);

  const loadLeads = useCallback(async () => {
    try {
      setError(null);
      setLeads(await vigilantApi.listLeads());
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Failed to load leads`);
    }
  }, [t]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const handleCreate = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      return;
    }

    try {
      setError(null);
      await vigilantApi.createLead({
        firstName,
        lastName,
        email: email || null,
        companyName: companyName || null,
        title: title || null,
        estimatedValue: Number(estimatedValue) || 0,
      });
      setFirstName('');
      setLastName('');
      setEmail('');
      setCompanyName('');
      setTitle('');
      await loadLeads();
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Failed to create lead`);
    }
  };

  const handleConvert = async (id: string) => {
    try {
      setError(null);
      await vigilantApi.convertLead(id, true);
      await loadLeads();
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Conversion failed`);
    }
  };

  const handleStatusChange = async (id: string, status: LeadStatus) => {
    try {
      await vigilantApi.updateLeadStatus(id, status);
      await loadLeads();
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Status update failed`);
    }
  };

  return (
    <VigilantPageShell title={t`Leads`} Icon={IconTarget}>
      {error && <StyledVigilantError>{error}</StyledVigilantError>}
      <StyledVigilantCard>
        <strong>{t`New Lead`}</strong>
        <StyledVigilantRow>
          <StyledVigilantInput
            placeholder={t`First name`}
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
          />
          <StyledVigilantInput
            placeholder={t`Last name`}
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
          />
          <StyledVigilantInput
            placeholder={t`Email`}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <StyledVigilantInput
            placeholder={t`Company`}
            value={companyName}
            onChange={(event) => setCompanyName(event.target.value)}
          />
          <StyledVigilantInput
            placeholder={t`Job title`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <StyledVigilantInput
            type="number"
            placeholder={t`Est. value`}
            value={estimatedValue}
            onChange={(event) => setEstimatedValue(event.target.value)}
          />
          <Button
            variant="solid"
            color="blue"
            onClick={() => void handleCreate()}
          >
            {t`Add Lead`}
          </Button>
        </StyledVigilantRow>
      </StyledVigilantCard>

      <StyledVigilantCard>
        <StyledVigilantTable>
          <thead>
            <tr>
              <th>{t`Name`}</th>
              <th>{t`Company`}</th>
              <th>{t`Email`}</th>
              <th>{t`Score`}</th>
              <th>{t`Est. Value`}</th>
              <th>{t`Status`}</th>
              <th>{t`Conversion`}</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id}>
                <td>
                  {lead.firstName} {lead.lastName}
                </td>
                <td>{lead.companyName ?? '—'}</td>
                <td>{lead.email ?? '—'}</td>
                <td>
                  <StyledVigilantBadge
                    tone={lead.rating === 'HOT' ? 'accent' : 'neutral'}
                  >
                    {lead.rating} ({lead.score})
                  </StyledVigilantBadge>
                </td>
                <td>
                  {lead.currencyCode} {lead.estimatedValue.toLocaleString()}
                </td>
                <td>
                  <StyledVigilantSelect
                    value={lead.status}
                    disabled={lead.status === 'CONVERTED'}
                    onChange={(event) =>
                      void handleStatusChange(
                        lead.id,
                        event.target.value as LeadStatus,
                      )
                    }
                  >
                    <option value="NEW">{t`New`}</option>
                    <option value="CONTACTED">{t`Contacted`}</option>
                    <option value="QUALIFIED">{t`Qualified`}</option>
                    <option value="UNQUALIFIED">{t`Unqualified`}</option>
                    <option value="CONVERTED">{t`Converted`}</option>
                  </StyledVigilantSelect>
                </td>
                <td>
                  {lead.status === 'CONVERTED' ? (
                    <StyledVigilantBadge tone="accent">
                      {t`Converted`}
                    </StyledVigilantBadge>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => void handleConvert(lead.id)}
                    >
                      {t`Convert`}
                    </Button>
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
