import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { vigilantApi } from '@/vigilant/api/vigilantApiClient';
import { SettingsVigilantSecurityShield } from '~/pages/settings/vigilant/SettingsVigilantSecurityShield';
import { VigilantLeadsPage } from '~/pages/vigilant/VigilantLeadsPage';
import { VigilantQuotesPage } from '~/pages/vigilant/VigilantQuotesPage';

jest.mock('@/ui/utilities/page-title/components/PageTitle', () => ({
  PageTitle: ({ title }: { title: string }) => <title>{title}</title>,
}));

jest.mock('@/ui/layout/page/components/PageContainer', () => ({
  PageContainer: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

jest.mock('@/ui/layout/page/components/PageHeader', () => ({
  PageHeader: ({
    title,
    children,
  }: {
    title: string;
    children?: React.ReactNode;
  }) => (
    <div>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

jest.mock('@/vigilant/api/vigilantApiClient', () => ({
  vigilantApi: {
    listLeads: jest.fn(),
    createLead: jest.fn(),
    convertLead: jest.fn(),
    updateLeadStatus: jest.fn(),
    listQuotes: jest.fn(),
    createQuote: jest.fn(),
    listRoleHierarchy: jest.fn(),
    listSharingRules: jest.fn(),
    listEncryptionPolicies: jest.fn(),
    listSecurityEvents: jest.fn(),
    testEncryption: jest.fn(),
  },
}));

describe('Vigilant Enterprise UI', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders leads and converts a lead on click', async () => {
    (vigilantApi.listLeads as jest.Mock).mockResolvedValue([
      {
        id: 'lead-1',
        workspaceId: 'ws-1',
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@analytical.io',
        phone: null,
        companyName: 'Analytical Engine',
        title: 'CTO',
        source: 'Inbound',
        status: 'QUALIFIED',
        rating: 'HOT',
        score: 95,
        currencyCode: 'USD',
        estimatedValue: 50000,
        notes: null,
        ownerMemberId: null,
        convertedAt: null,
        convertedCompanyId: null,
        convertedPersonId: null,
        convertedOpportunityId: null,
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      },
    ]);
    (vigilantApi.convertLead as jest.Mock).mockResolvedValue({});

    render(
      <MemoryRouter>
        <VigilantLeadsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Convert' }));

    await waitFor(() => {
      expect(vigilantApi.convertLead).toHaveBeenCalledWith('lead-1', true);
    });
  });

  it('computes live quote total preview and renders quotes', async () => {
    (vigilantApi.listQuotes as jest.Mock).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <VigilantQuotesPage />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/Estimated Total: USD 1296\.00/),
    ).toBeInTheDocument();
  });

  it('renders security shield and tests AES-256-GCM encryption', async () => {
    (vigilantApi.listRoleHierarchy as jest.Mock).mockResolvedValue([]);
    (vigilantApi.listSharingRules as jest.Mock).mockResolvedValue([]);
    (vigilantApi.listEncryptionPolicies as jest.Mock).mockResolvedValue([]);
    (vigilantApi.listSecurityEvents as jest.Mock).mockResolvedValue([]);
    (vigilantApi.testEncryption as jest.Mock).mockResolvedValue({
      encrypted: 'v1:aes256gcm:mockcipher',
      decrypted: 'SSN-987-65-4321',
      masked: '•••••••••••4321',
    });

    render(
      <MemoryRouter>
        <SettingsVigilantSecurityShield />
      </MemoryRouter>,
    );

    await userEvent.click(
      await screen.findByRole('button', { name: 'Test Encrypt / Decrypt' }),
    );

    expect(await screen.findByText('•••••••••••4321')).toBeInTheDocument();
  });
});
