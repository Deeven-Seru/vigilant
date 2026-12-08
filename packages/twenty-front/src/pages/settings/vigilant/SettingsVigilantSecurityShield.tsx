import { vigilantApi } from '@/vigilant/api/vigilantApiClient';
import {
  StyledVigilantBadge,
  StyledVigilantCard,
  StyledVigilantError,
  StyledVigilantGrid,
  StyledVigilantInput,
  StyledVigilantRow,
  StyledVigilantTable,
  VigilantPageShell,
} from '@/vigilant/components/VigilantPageShell';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useEffect, useState } from 'react';
import {
  type EncryptionPolicyRecord,
  type RoleHierarchyNodeRecord,
  type SecurityEventRecord,
  type SharingRuleRecord,
} from 'twenty-shared/types';
import { IconShield } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const SettingsVigilantSecurityShield = () => {
  const { t } = useLingui();
  const [hierarchy, setHierarchy] = useState<RoleHierarchyNodeRecord[]>([]);
  const [sharingRules, setSharingRules] = useState<SharingRuleRecord[]>([]);
  const [policies, setPolicies] = useState<EncryptionPolicyRecord[]>([]);
  const [events, setEvents] = useState<SecurityEventRecord[]>([]);
  const [roleId, setRoleId] = useState('');
  const [roleLabel, setRoleLabel] = useState('');
  const [parentRoleId, setParentRoleId] = useState('');
  const [plaintext, setPlaintext] = useState('SSN-987-65-4321');
  const [encryptionResult, setEncryptionResult] = useState<{
    encrypted: string;
    decrypted: string;
    masked: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [h, s, p, e] = await Promise.all([
        vigilantApi.listRoleHierarchy(),
        vigilantApi.listSharingRules(),
        vigilantApi.listEncryptionPolicies(),
        vigilantApi.listSecurityEvents(),
      ]);

      setHierarchy(h);
      setSharingRules(s);
      setPolicies(p);
      setEvents(e);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t`Failed to load security shield`,
      );
    }
  }, [t]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return (
    <VigilantPageShell title={t`Shield & Role Hierarchy`} Icon={IconShield}>
      {error && <StyledVigilantError>{error}</StyledVigilantError>}
      <StyledVigilantGrid>
        <StyledVigilantCard>
          <strong>{t`Role Hierarchy`}</strong>
          <StyledVigilantRow>
            <StyledVigilantInput
              placeholder={t`Role ID`}
              value={roleId}
              onChange={(event) => setRoleId(event.target.value)}
            />
            <StyledVigilantInput
              placeholder={t`Role Label`}
              value={roleLabel}
              onChange={(event) => setRoleLabel(event.target.value)}
            />
            <StyledVigilantInput
              placeholder={t`Parent Role ID (optional)`}
              value={parentRoleId}
              onChange={(event) => setParentRoleId(event.target.value)}
            />
            <Button
              variant="solid"
              color="blue"
              onClick={() =>
                roleId.trim() &&
                roleLabel.trim() &&
                void vigilantApi
                  .upsertRoleHierarchyNode({
                    roleId,
                    roleLabel,
                    parentRoleId: parentRoleId || null,
                  })
                  .then(() => {
                    setRoleId('');
                    setRoleLabel('');
                    setParentRoleId('');
                    return loadAll();
                  })
              }
            >
              {t`Save Role Node`}
            </Button>
          </StyledVigilantRow>
          {hierarchy.map((node) => (
            <div key={node.id}>
              {node.roleLabel} ({node.roleId}) ←{' '}
              {node.parentRoleId ?? t`Top Level`}
            </div>
          ))}
          <strong>
            {t`Sharing Rules`}: {sharingRules.length}
          </strong>
        </StyledVigilantCard>

        <StyledVigilantCard>
          <strong>{t`AES-256-GCM Field Encryption`}</strong>
          <StyledVigilantRow>
            <StyledVigilantInput
              value={plaintext}
              onChange={(event) => setPlaintext(event.target.value)}
            />
            <Button
              variant="solid"
              color="blue"
              onClick={() =>
                void vigilantApi
                  .testEncryption(plaintext, 'LAST_4')
                  .then(setEncryptionResult)
              }
            >
              {t`Test Encrypt / Decrypt`}
            </Button>
          </StyledVigilantRow>
          {encryptionResult && (
            <div>
              <div>
                <strong>{t`Masked`}:</strong> {encryptionResult.masked}
              </div>
              <div>
                <strong>{t`Ciphertext`}:</strong>{' '}
                <code>{encryptionResult.encrypted.slice(0, 44)}...</code>
              </div>
              <div>
                <strong>{t`Decrypted`}:</strong> {encryptionResult.decrypted}
              </div>
            </div>
          )}
          <strong>
            {t`Active Policies`}: {policies.length}
          </strong>
        </StyledVigilantCard>
      </StyledVigilantGrid>

      <StyledVigilantCard>
        <strong>{t`Event Monitoring Log`}</strong>
        <StyledVigilantTable>
          <thead>
            <tr>
              <th>{t`Event`}</th>
              <th>{t`Resource`}</th>
              <th>{t`Severity`}</th>
              <th>{t`Timestamp`}</th>
            </tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id}>
                <td>{event.eventType}</td>
                <td>{event.resourceName ?? '—'}</td>
                <td>
                  <StyledVigilantBadge
                    tone={
                      event.severity === 'CRITICAL'
                        ? 'danger'
                        : event.severity === 'WARNING'
                          ? 'accent'
                          : 'neutral'
                    }
                  >
                    {event.severity}
                  </StyledVigilantBadge>
                </td>
                <td>{event.createdAt}</td>
              </tr>
            ))}
          </tbody>
        </StyledVigilantTable>
      </StyledVigilantCard>
    </VigilantPageShell>
  );
};
