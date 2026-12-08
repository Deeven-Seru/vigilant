export type LeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'UNQUALIFIED'
  | 'CONVERTED';

export type LeadRating = 'HOT' | 'WARM' | 'COLD';

export type LeadRecord = {
  id: string;
  workspaceId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  companyName: string | null;
  title: string | null;
  source: string | null;
  status: LeadStatus;
  rating: LeadRating;
  score: number;
  currencyCode: string;
  estimatedValue: number;
  notes: string | null;
  ownerMemberId: string | null;
  convertedAt: string | null;
  convertedCompanyId: string | null;
  convertedPersonId: string | null;
  convertedOpportunityId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProductRecord = {
  id: string;
  workspaceId: string;
  name: string;
  sku: string;
  category: string | null;
  description: string | null;
  defaultUnitPrice: number;
  currencyCode: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PriceBookRecord = {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  currencyCode: string;
  isStandard: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PriceBookEntryRecord = {
  id: string;
  workspaceId: string;
  priceBookId: string;
  productId: string;
  productName?: string;
  productSku?: string;
  unitPrice: number;
  currencyCode: string;
  useStandardPrice: boolean;
  isActive: boolean;
};

export type QuoteStatus =
  | 'DRAFT'
  | 'NEEDS_REVIEW'
  | 'APPROVED'
  | 'PRESENTED'
  | 'ACCEPTED'
  | 'REJECTED';

export type QuoteLineItemInput = {
  productId?: string | null;
  name: string;
  description?: string | null;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
};

export type QuoteLineItemRecord = QuoteLineItemInput & {
  id: string;
  quoteId: string;
  lineTotal: number;
};

export type QuoteRecord = {
  id: string;
  workspaceId: string;
  quoteNumber: string;
  name: string;
  opportunityId: string | null;
  companyId: string | null;
  contactId: string | null;
  priceBookId: string | null;
  status: QuoteStatus;
  currencyCode: string;
  discountPercent: number;
  taxRatePercent: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  validUntil: string | null;
  terms: string | null;
  lineItems: QuoteLineItemRecord[];
  createdAt: string;
  updatedAt: string;
};

export type ForecastCategory = 'PIPELINE' | 'BEST_CASE' | 'COMMIT' | 'CLOSED';

export type ForecastQuotaRecord = {
  id: string;
  workspaceId: string;
  period: string;
  ownerMemberId: string;
  ownerName: string;
  quotaAmount: number;
  currencyCode: string;
};

export type ForecastOverrideRecord = {
  id: string;
  workspaceId: string;
  period: string;
  ownerMemberId: string;
  category: ForecastCategory;
  adjustedAmount: number;
  note: string | null;
  updatedByMemberId: string | null;
  updatedAt: string;
};

export type ForecastOwnerSummary = {
  ownerMemberId: string;
  ownerName: string;
  period: string;
  currencyCode: string;
  quotaAmount: number;
  pipelineAmount: number;
  bestCaseAmount: number;
  commitAmount: number;
  closedAmount: number;
  effectiveCommitAmount: number;
  attainmentPercent: number;
  overrides: ForecastOverrideRecord[];
};

export type CaseStatus =
  | 'NEW'
  | 'WORKING'
  | 'WAITING_ON_CUSTOMER'
  | 'ESCALATED'
  | 'CLOSED';

export type CasePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type SupportQueueRecord = {
  id: string;
  workspaceId: string;
  name: string;
  email: string | null;
  memberIds: string[];
  isActive: boolean;
};

export type EscalationRuleRecord = {
  id: string;
  workspaceId: string;
  name: string;
  targetPriority: CasePriority;
  maxOpenMinutes: number;
  escalateToPriority: CasePriority;
  escalateToQueueId: string | null;
  isActive: boolean;
};

export type EntitlementRecord = {
  id: string;
  workspaceId: string;
  name: string;
  accountName: string | null;
  firstResponseMinutes: number;
  resolutionMinutes: number;
  isActive: boolean;
};

export type CaseMilestoneRecord = {
  id: string;
  caseId: string;
  name: string;
  targetAt: string;
  completedAt: string | null;
  isViolated: boolean;
};

export type SupportCaseRecord = {
  id: string;
  workspaceId: string;
  caseNumber: string;
  subject: string;
  description: string | null;
  status: CaseStatus;
  priority: CasePriority;
  origin: string;
  contactEmail: string | null;
  queueId: string | null;
  entitlementId: string | null;
  ownerMemberId: string | null;
  isEscalated: boolean;
  slaBreached: boolean;
  milestones: CaseMilestoneRecord[];
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
};

export type KnowledgeArticleStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export type KnowledgeArticleRecord = {
  id: string;
  workspaceId: string;
  title: string;
  slug: string;
  category: string;
  summary: string | null;
  body: string;
  status: KnowledgeArticleStatus;
  viewCount: number;
  helpfulCount: number;
  createdAt: string;
  updatedAt: string;
};

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'RECALLED';

export type ApprovalProcessRecord = {
  id: string;
  workspaceId: string;
  name: string;
  targetObjectName: string;
  entryCriteriaDescription: string | null;
  minAmountThreshold: number | null;
  approverIds: string[];
  requireAllApprovers: boolean;
  isActive: boolean;
};

export type ApprovalRequestRecord = {
  id: string;
  workspaceId: string;
  processId: string;
  processName?: string;
  targetObjectName: string;
  targetRecordId: string;
  targetRecordLabel: string;
  submittedByMemberId: string | null;
  currentStepIndex: number;
  currentApproverId: string | null;
  status: ApprovalStatus;
  comments: string | null;
  decidedAt: string | null;
  createdAt: string;
};

export type RecordTypeRecord = {
  id: string;
  workspaceId: string;
  objectName: string;
  name: string;
  developerName: string;
  description: string | null;
  allowedStageValues: string[];
  defaultStageValue: string | null;
  isDefault: boolean;
  isActive: boolean;
};

export type RollupAggregateOperation = 'COUNT' | 'SUM' | 'AVG' | 'MIN' | 'MAX';

export type ReportFilterRule = {
  field: string;
  operator: 'eq' | 'neq' | 'contains' | 'gt' | 'lt';
  value: string;
};

export type ReportDefinitionRecord = {
  id: string;
  workspaceId: string;
  name: string;
  reportType: string;
  primaryObjectName: string;
  selectedColumns: string[];
  groupByField: string | null;
  aggregateOperation: RollupAggregateOperation;
  aggregateField: string | null;
  filters: ReportFilterRule[];
  chartType: 'TABLE' | 'BAR' | 'PIE';
  createdAt: string;
};

export type ReportRunResult = {
  columns: string[];
  rows: Record<string, unknown>[];
  groups: { key: string; count: number; aggregateValue: number }[];
  totalRows: number;
};

export type StageHistoryRecord = {
  id: string;
  workspaceId: string;
  objectName: string;
  recordId: string;
  recordLabel: string;
  fromStage: string | null;
  toStage: string;
  enteredAt: string;
  exitedAt: string | null;
  durationHours: number | null;
};

export type ReportSubscriptionRecord = {
  id: string;
  workspaceId: string;
  reportId: string;
  reportName?: string;
  recipientEmails: string[];
  cronExpression: string;
  isActive: boolean;
  lastRunAt: string | null;
};

export type CurrencyRateRecord = {
  id: string;
  workspaceId: string;
  currencyCode: string;
  rateToBase: number;
  isBaseCurrency: boolean;
  isActive: boolean;
  updatedAt: string;
};

export type RoleHierarchyNodeRecord = {
  id: string;
  workspaceId: string;
  roleId: string;
  roleLabel: string;
  parentRoleId: string | null;
};

export type SharingRuleRecord = {
  id: string;
  workspaceId: string;
  name: string;
  objectName: string;
  sourceRoleId: string;
  targetRoleId: string;
  accessLevel: 'READ' | 'READ_WRITE';
  isActive: boolean;
};

export type SecurityEventRecord = {
  id: string;
  workspaceId: string;
  eventType: string;
  actorEmail: string | null;
  resourceName: string | null;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  details: Record<string, unknown>;
  createdAt: string;
};

export type EncryptionPolicyRecord = {
  id: string;
  workspaceId: string;
  objectName: string;
  fieldName: string;
  algorithm: 'AES-256-GCM';
  maskMode: 'LAST_4' | 'FULL_MASK';
  isActive: boolean;
};
