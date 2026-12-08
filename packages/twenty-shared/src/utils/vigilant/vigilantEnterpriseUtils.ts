import {
  type LeadRating,
  type QuoteLineItemInput,
  type RollupAggregateOperation,
} from '@/types/VigilantEnterpriseTypes';

const roundCurrency = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export type QuoteTotalsComputation = {
  lineTotals: number[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
};

export const computeQuoteTotals = ({
  lineItems,
  discountPercent,
  taxRatePercent,
}: {
  lineItems: Pick<
    QuoteLineItemInput,
    'quantity' | 'unitPrice' | 'discountPercent'
  >[];
  discountPercent: number;
  taxRatePercent: number;
}): QuoteTotalsComputation => {
  const lineTotals = lineItems.map((item) => {
    const gross = Math.max(0, item.quantity) * Math.max(0, item.unitPrice);
    const lineDiscount =
      gross * (Math.min(100, Math.max(0, item.discountPercent)) / 100);

    return roundCurrency(gross - lineDiscount);
  });

  const subtotal = roundCurrency(
    lineTotals.reduce((accumulator, value) => accumulator + value, 0),
  );
  const clampedDiscount = Math.min(100, Math.max(0, discountPercent));
  const discountAmount = roundCurrency(subtotal * (clampedDiscount / 100));
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const clampedTaxRate = Math.max(0, taxRatePercent);
  const taxAmount = roundCurrency(taxableAmount * (clampedTaxRate / 100));
  const grandTotal = roundCurrency(taxableAmount + taxAmount);

  return {
    lineTotals,
    subtotal,
    discountAmount,
    taxAmount,
    grandTotal,
  };
};

export const convertCurrencyAmount = ({
  amount,
  fromRateToBase,
  toRateToBase,
}: {
  amount: number;
  fromRateToBase: number;
  toRateToBase: number;
}): number => {
  if (fromRateToBase <= 0 || toRateToBase <= 0) {
    return roundCurrency(amount);
  }

  // Convert source -> workspace base currency -> target currency
  const amountInBase = amount / fromRateToBase;

  return roundCurrency(amountInBase * toRateToBase);
};

export const scoreLeadRecord = ({
  email,
  phone,
  companyName,
  title,
  source,
  estimatedValue,
}: {
  email?: string | null;
  phone?: string | null;
  companyName?: string | null;
  title?: string | null;
  source?: string | null;
  estimatedValue?: number | null;
}): { score: number; rating: LeadRating } => {
  let score = 15;

  if (email && email.includes('@')) {
    score += 15;
    if (!/(gmail|yahoo|hotmail|outlook)\./i.test(email)) {
      score += 10;
    }
  }

  if (phone && phone.trim().length >= 7) {
    score += 10;
  }

  if (companyName && companyName.trim().length > 1) {
    score += 15;
  }

  if (
    title &&
    /(vp|director|head|chief|cto|ceo|cfo|cro|founder|owner|manager)/i.test(
      title,
    )
  ) {
    score += 15;
  }

  if (source && /(referral|inbound|partner|demo)/i.test(source)) {
    score += 10;
  }

  if (typeof estimatedValue === 'number' && estimatedValue >= 10000) {
    score += 10;
  }

  const clampedScore = Math.min(100, Math.max(0, score));
  const rating: LeadRating =
    clampedScore >= 75 ? 'HOT' : clampedScore >= 45 ? 'WARM' : 'COLD';

  return { score: clampedScore, rating };
};

export const evaluateRollupValues = (
  values: number[],
  operation: RollupAggregateOperation,
): number => {
  if (operation === 'COUNT') {
    return values.length;
  }

  if (values.length === 0) {
    return 0;
  }

  switch (operation) {
    case 'SUM':
      return roundCurrency(
        values.reduce((accumulator, value) => accumulator + value, 0),
      );
    case 'AVG':
      return roundCurrency(
        values.reduce((accumulator, value) => accumulator + value, 0) /
          values.length,
      );
    case 'MIN':
      return Math.min(...values);
    case 'MAX':
      return Math.max(...values);
  }
};

export const computeStageDurationHours = ({
  enteredAt,
  exitedAt,
}: {
  enteredAt: Date | string;
  exitedAt: Date | string;
}): number => {
  const startMs = new Date(enteredAt).getTime();
  const endMs = new Date(exitedAt).getTime();

  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return 0;
  }

  return Math.round(((endMs - startMs) / 3600000) * 100) / 100;
};
