/* @license Enterprise */

import { BillingEntitlementKey } from 'src/engine/core-modules/billing/enums/billing-entitlement-key.enum';
import { isValidationRuleEnforcementEnabled } from 'src/engine/twenty-orm/utils/is-validation-rule-enforcement-enabled.util';

describe('isValidationRuleEnforcementEnabled', () => {
  it('enforces rules on an Organization plan workspace', () => {
    expect(
      isValidationRuleEnforcementEnabled({
        billingEntitlements: { [BillingEntitlementKey.VALIDATION_RULES]: true },
        hasValidEnterprisePlan: true,
        isBillingEnabled: true,
      }),
    ).toBe(true);
  });

  it('enforces rules on a self-hosted instance with a valid Organization key', () => {
    expect(
      isValidationRuleEnforcementEnabled({
        billingEntitlements: {},
        hasValidEnterprisePlan: true,
        isBillingEnabled: false,
      }),
    ).toBe(true);
  });

  it('enforces rules without billing or organization key when unlocked in Vigilant', () => {
    expect(
      isValidationRuleEnforcementEnabled({
        billingEntitlements: {},
        hasValidEnterprisePlan: false,
        isBillingEnabled: false,
      }),
    ).toBe(true);
  });

  it('stops enforcing rules when the workspace plan does not include them', () => {
    expect(
      isValidationRuleEnforcementEnabled({
        billingEntitlements: {
          [BillingEntitlementKey.VALIDATION_RULES]: false,
        },
        hasValidEnterprisePlan: true,
        isBillingEnabled: true,
      }),
    ).toBe(false);
  });
});
