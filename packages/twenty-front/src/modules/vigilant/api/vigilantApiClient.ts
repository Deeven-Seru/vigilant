import { SESSION_COOKIE_OPT_IN_HEADER_NAME } from 'twenty-shared/constants';
import {
  type ApprovalProcessRecord,
  type ApprovalRequestRecord,
  type CasePriority,
  type CaseStatus,
  type CurrencyRateRecord,
  type EncryptionPolicyRecord,
  type EntitlementRecord,
  type EscalationRuleRecord,
  type ForecastCategory,
  type ForecastOwnerSummary,
  type KnowledgeArticleRecord,
  type KnowledgeArticleStatus,
  type LeadRecord,
  type LeadStatus,
  type PriceBookEntryRecord,
  type PriceBookRecord,
  type ProductRecord,
  type QuoteLineItemInput,
  type QuoteRecord,
  type QuoteStatus,
  type RecordTypeRecord,
  type ReportDefinitionRecord,
  type ReportFilterRule,
  type ReportRunResult,
  type ReportSubscriptionRecord,
  type RoleHierarchyNodeRecord,
  type RollupAggregateOperation,
  type SecurityEventRecord,
  type SharingRuleRecord,
  type StageHistoryRecord,
  type SupportCaseRecord,
  type SupportQueueRecord,
} from 'twenty-shared/types';

import { REST_API_BASE_URL } from '@/apollo/constants/RestApiBaseUrl';

const vigilantFetch = async <TResponse>(
  path: string,
  options?: RequestInit,
): Promise<TResponse> => {
  const response = await fetch(`${REST_API_BASE_URL}/vigilant/${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      [SESSION_COOKIE_OPT_IN_HEADER_NAME]: '1',
      ...(options?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const message = await response.text().catch(() => response.statusText);

    throw new Error(message || `Request failed (${response.status})`);
  }

  return response.json() as Promise<TResponse>;
};

export const vigilantApi = {
  // Sales
  listLeads: () => vigilantFetch<LeadRecord[]>('leads'),
  createLead: (body: {
    firstName: string;
    lastName: string;
    email?: string | null;
    phone?: string | null;
    companyName?: string | null;
    title?: string | null;
    source?: string | null;
    currencyCode?: string;
    estimatedValue?: number;
  }) =>
    vigilantFetch<LeadRecord>('leads', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateLeadStatus: (id: string, status: LeadStatus) =>
    vigilantFetch<LeadRecord>(`leads/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  convertLead: (id: string, createOpportunity = true) =>
    vigilantFetch<LeadRecord>(`leads/${id}/convert`, {
      method: 'POST',
      body: JSON.stringify({ createOpportunity }),
    }),

  listProducts: () => vigilantFetch<ProductRecord[]>('products'),
  createProduct: (body: {
    name: string;
    sku: string;
    category?: string | null;
    defaultUnitPrice: number;
    currencyCode?: string;
  }) =>
    vigilantFetch<ProductRecord>('products', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listPriceBooks: () => vigilantFetch<PriceBookRecord[]>('price-books'),
  createPriceBook: (body: {
    name: string;
    currencyCode?: string;
    isStandard?: boolean;
  }) =>
    vigilantFetch<PriceBookRecord>('price-books', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listPriceBookEntries: (priceBookId: string) =>
    vigilantFetch<PriceBookEntryRecord[]>(`price-books/${priceBookId}/entries`),
  upsertPriceBookEntry: (
    priceBookId: string,
    body: { productId: string; unitPrice: number; currencyCode?: string },
  ) =>
    vigilantFetch<PriceBookEntryRecord>(`price-books/${priceBookId}/entries`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listQuotes: () => vigilantFetch<QuoteRecord[]>('quotes'),
  createQuote: (body: {
    name: string;
    currencyCode?: string;
    discountPercent?: number;
    taxRatePercent?: number;
    validUntil?: string | null;
    terms?: string | null;
    lineItems: QuoteLineItemInput[];
  }) =>
    vigilantFetch<QuoteRecord>('quotes', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateQuoteStatus: (id: string, status: QuoteStatus) =>
    vigilantFetch<QuoteRecord>(`quotes/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  downloadQuotePdf: async (id: string, quoteNumber: string) => {
    const response = await fetch(
      `${REST_API_BASE_URL}/vigilant/quotes/${id}/pdf`,
      {
        credentials: 'include',
        headers: { [SESSION_COOKIE_OPT_IN_HEADER_NAME]: '1' },
      },
    );

    if (!response.ok) {
      throw new Error(`Failed to export quote PDF (${response.status})`);
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `Vigilant-Quote-${quoteNumber}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  },

  getForecastSummary: (period: string) =>
    vigilantFetch<ForecastOwnerSummary[]>(
      `forecasts?period=${encodeURIComponent(period)}`,
    ),
  upsertForecastQuota: (body: {
    period: string;
    ownerMemberId: string;
    ownerName: string;
    quotaAmount: number;
    currencyCode?: string;
  }) =>
    vigilantFetch('forecasts/quotas', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  upsertForecastOverride: (body: {
    period: string;
    ownerMemberId: string;
    category: ForecastCategory;
    adjustedAmount: number;
    note?: string | null;
  }) =>
    vigilantFetch('forecasts/overrides', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Service Desk
  listQueues: () => vigilantFetch<SupportQueueRecord[]>('queues'),
  createQueue: (body: {
    name: string;
    email?: string | null;
    memberIds?: string[];
  }) =>
    vigilantFetch<SupportQueueRecord>('queues', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listEscalationRules: () =>
    vigilantFetch<EscalationRuleRecord[]>('escalation-rules'),
  createEscalationRule: (body: {
    name: string;
    targetPriority: CasePriority;
    maxOpenMinutes: number;
    escalateToPriority: CasePriority;
    escalateToQueueId?: string | null;
  }) =>
    vigilantFetch<EscalationRuleRecord>('escalation-rules', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  evaluateEscalations: () =>
    vigilantFetch<{ escalatedCount: number }>('escalation-rules/evaluate', {
      method: 'POST',
    }),
  listEntitlements: () => vigilantFetch<EntitlementRecord[]>('entitlements'),
  createEntitlement: (body: {
    name: string;
    accountName?: string | null;
    firstResponseMinutes: number;
    resolutionMinutes: number;
  }) =>
    vigilantFetch<EntitlementRecord>('entitlements', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listCases: () => vigilantFetch<SupportCaseRecord[]>('cases'),
  createCase: (body: {
    subject: string;
    description?: string | null;
    priority?: CasePriority;
    contactEmail?: string | null;
    queueId?: string | null;
    entitlementId?: string | null;
  }) =>
    vigilantFetch<SupportCaseRecord>('cases', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateCaseStatus: (id: string, status: CaseStatus) =>
    vigilantFetch<SupportCaseRecord>(`cases/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  completeMilestone: (id: string) =>
    vigilantFetch(`milestones/${id}/complete`, { method: 'POST' }),

  listKnowledge: (query?: string) =>
    vigilantFetch<KnowledgeArticleRecord[]>(
      `knowledge${query ? `?q=${encodeURIComponent(query)}` : ''}`,
    ),
  createKnowledge: (body: {
    title: string;
    category?: string;
    summary?: string | null;
    body: string;
    status?: KnowledgeArticleStatus;
  }) =>
    vigilantFetch<KnowledgeArticleRecord>('knowledge', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateKnowledgeStatus: (id: string, status: KnowledgeArticleStatus) =>
    vigilantFetch<KnowledgeArticleRecord>(`knowledge/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  markKnowledgeHelpful: (id: string) =>
    vigilantFetch<KnowledgeArticleRecord>(`knowledge/${id}/helpful`, {
      method: 'POST',
    }),

  // Platform
  listApprovalProcesses: () =>
    vigilantFetch<ApprovalProcessRecord[]>('approval-processes'),
  createApprovalProcess: (body: {
    name: string;
    targetObjectName: string;
    minAmountThreshold?: number | null;
    approverIds: string[];
    requireAllApprovers?: boolean;
  }) =>
    vigilantFetch<ApprovalProcessRecord>('approval-processes', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listApprovalRequests: () =>
    vigilantFetch<ApprovalRequestRecord[]>('approval-requests'),
  submitApprovalRequest: (body: {
    processId: string;
    targetRecordId: string;
    targetRecordLabel: string;
    recordAmount?: number;
  }) =>
    vigilantFetch<ApprovalRequestRecord>('approval-requests', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  decideApprovalRequest: (
    id: string,
    decision: 'APPROVE' | 'REJECT' | 'RECALL',
    comments?: string,
  ) =>
    vigilantFetch<ApprovalRequestRecord>(`approval-requests/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ decision, comments }),
    }),
  listRecordTypes: (objectName?: string) =>
    vigilantFetch<RecordTypeRecord[]>(
      `record-types${objectName ? `?objectName=${encodeURIComponent(objectName)}` : ''}`,
    ),
  createRecordType: (body: {
    objectName: string;
    name: string;
    allowedStageValues: string[];
    defaultStageValue?: string | null;
    isDefault?: boolean;
  }) =>
    vigilantFetch<RecordTypeRecord>('record-types', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Analytics
  listReports: () => vigilantFetch<ReportDefinitionRecord[]>('reports'),
  createReport: (body: {
    name: string;
    reportType: string;
    primaryObjectName: string;
    selectedColumns: string[];
    groupByField?: string | null;
    aggregateOperation?: RollupAggregateOperation;
    aggregateField?: string | null;
    filters?: ReportFilterRule[];
    chartType?: 'TABLE' | 'BAR' | 'PIE';
  }) =>
    vigilantFetch<ReportDefinitionRecord>('reports', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  runReport: (id: string) =>
    vigilantFetch<ReportRunResult>(`reports/${id}/run`),
  listStageHistory: () => vigilantFetch<StageHistoryRecord[]>('stage-history'),
  getStageVelocity: () =>
    vigilantFetch<
      Array<{ stage: string; transitions: number; averageHours: number }>
    >('stage-history/velocity'),
  recordStageTransition: (body: {
    objectName: string;
    recordId: string;
    recordLabel: string;
    toStage: string;
  }) =>
    vigilantFetch<StageHistoryRecord>('stage-history', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listReportSubscriptions: () =>
    vigilantFetch<ReportSubscriptionRecord[]>('report-subscriptions'),
  createReportSubscription: (body: {
    reportId: string;
    recipientEmails: string[];
    cronExpression?: string;
  }) =>
    vigilantFetch<ReportSubscriptionRecord>('report-subscriptions', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Security & Multi-Currency
  listCurrencies: () => vigilantFetch<CurrencyRateRecord[]>('currencies'),
  upsertCurrency: (body: {
    currencyCode: string;
    rateToBase: number;
    isBaseCurrency?: boolean;
  }) =>
    vigilantFetch<CurrencyRateRecord>('currencies', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  convertCurrency: (body: {
    amount: number;
    fromCurrency: string;
    toCurrency: string;
  }) =>
    vigilantFetch<{
      convertedAmount: number;
      fromRate: number;
      toRate: number;
    }>('currencies/convert', { method: 'POST', body: JSON.stringify(body) }),
  listRoleHierarchy: () =>
    vigilantFetch<RoleHierarchyNodeRecord[]>('role-hierarchy'),
  upsertRoleHierarchyNode: (body: {
    roleId: string;
    roleLabel: string;
    parentRoleId?: string | null;
  }) =>
    vigilantFetch<RoleHierarchyNodeRecord>('role-hierarchy', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listSharingRules: () => vigilantFetch<SharingRuleRecord[]>('sharing-rules'),
  createSharingRule: (body: {
    name: string;
    objectName: string;
    sourceRoleId: string;
    targetRoleId: string;
    accessLevel?: 'READ' | 'READ_WRITE';
  }) =>
    vigilantFetch<SharingRuleRecord>('sharing-rules', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listEncryptionPolicies: () =>
    vigilantFetch<EncryptionPolicyRecord[]>('encryption-policies'),
  createEncryptionPolicy: (body: {
    objectName: string;
    fieldName: string;
    maskMode?: 'LAST_4' | 'FULL_MASK';
  }) =>
    vigilantFetch<EncryptionPolicyRecord>('encryption-policies', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  testEncryption: (plaintext: string, maskMode: 'LAST_4' | 'FULL_MASK') =>
    vigilantFetch<{ encrypted: string; decrypted: string; masked: string }>(
      'encryption/test',
      { method: 'POST', body: JSON.stringify({ plaintext, maskMode }) },
    ),
  listSecurityEvents: () =>
    vigilantFetch<SecurityEventRecord[]>('security-events'),
  logSecurityEvent: (body: {
    eventType: string;
    resourceName?: string | null;
    severity?: 'INFO' | 'WARNING' | 'CRITICAL';
  }) =>
    vigilantFetch<SecurityEventRecord>('security-events', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};
