/* @license Enterprise */

import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';

export const ENTITLEMENT_KEYS_GRANTED_WITHOUT_BILLING: BillingEntitlementKey[] =
  [
    BillingEntitlementKey.CUSTOM_ROLES,
    BillingEntitlementKey.VALIDATION_RULES,
    BillingEntitlementKey.RLS,
    BillingEntitlementKey.RECORD_SHARING,
    BillingEntitlementKey.AUDIT_LOGS,
    BillingEntitlementKey.SSO,
    BillingEntitlementKey.CUSTOM_DOMAIN,
  ];
