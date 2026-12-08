import {
  computeQuoteTotals,
  computeStageDurationHours,
  convertCurrencyAmount,
  evaluateRollupValues,
  scoreLeadRecord,
} from '@/utils/vigilant/vigilantEnterpriseUtils';

describe('vigilantEnterpriseUtils', () => {
  it('computes quote line totals, discounts, taxes, and grand total', () => {
    const result = computeQuoteTotals({
      lineItems: [
        { quantity: 2, unitPrice: 100, discountPercent: 10 },
        { quantity: 1, unitPrice: 50, discountPercent: 0 },
      ],
      discountPercent: 10,
      taxRatePercent: 8,
    });

    expect(result.lineTotals).toEqual([180, 50]);
    expect(result.subtotal).toBe(230);
    expect(result.discountAmount).toBe(23);
    expect(result.taxAmount).toBe(16.56);
    expect(result.grandTotal).toBe(223.56);
  });

  it('converts multi-currency amounts through base exchange rates', () => {
    // Base = USD (1.0), EUR rate = 0.92, INR rate = 84.0
    const eurToUsd = convertCurrencyAmount({
      amount: 92,
      fromRateToBase: 0.92,
      toRateToBase: 1,
    });
    const eurToInr = convertCurrencyAmount({
      amount: 92,
      fromRateToBase: 0.92,
      toRateToBase: 84,
    });

    expect(eurToUsd).toBe(100);
    expect(eurToInr).toBe(8400);
  });

  it('scores leads predictively and assigns rating tiers', () => {
    const hotLead = scoreLeadRecord({
      email: 'vp@acme-corp.com',
      phone: '+1-555-0100',
      companyName: 'Acme Corp',
      title: 'VP of Sales',
      source: 'Inbound Demo',
      estimatedValue: 50000,
    });
    const coldLead = scoreLeadRecord({
      email: 'user@gmail.com',
    });

    expect(hotLead.score).toBe(100);
    expect(hotLead.rating).toBe('HOT');
    expect(coldLead.score).toBe(30);
    expect(coldLead.rating).toBe('COLD');
  });

  it('evaluates roll-up summary aggregations and stage duration hours', () => {
    expect(evaluateRollupValues([10, 20, 30], 'COUNT')).toBe(3);
    expect(evaluateRollupValues([10, 20, 30], 'SUM')).toBe(60);
    expect(evaluateRollupValues([10, 20, 30], 'AVG')).toBe(20);
    expect(evaluateRollupValues([10, 20, 30], 'MIN')).toBe(10);
    expect(evaluateRollupValues([10, 20, 30], 'MAX')).toBe(30);
    expect(evaluateRollupValues([], 'SUM')).toBe(0);

    expect(
      computeStageDurationHours({
        enteredAt: '2026-12-01T10:00:00Z',
        exitedAt: '2026-12-01T16:30:00Z',
      }),
    ).toBe(6.5);
  });
});
