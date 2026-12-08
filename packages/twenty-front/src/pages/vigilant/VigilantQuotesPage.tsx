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
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  type QuoteLineItemInput,
  type QuoteRecord,
  type QuoteStatus,
} from 'twenty-shared/types';
import { computeQuoteTotals } from 'twenty-shared/utils';
import { IconFileText } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const VigilantQuotesPage = () => {
  const { t } = useLingui();
  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [name, setName] = useState('');
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [taxRatePercent, setTaxRatePercent] = useState('8');
  const [lineItems, setLineItems] = useState<QuoteLineItemInput[]>([
    {
      name: 'Vigilant Enterprise License',
      quantity: 10,
      unitPrice: 120,
      discountPercent: 0,
    },
  ]);
  const [error, setError] = useState<string | null>(null);

  const previewTotals = useMemo(
    () =>
      computeQuoteTotals({
        lineItems,
        discountPercent: Number(discountPercent) || 0,
        taxRatePercent: Number(taxRatePercent) || 0,
      }),
    [discountPercent, lineItems, taxRatePercent],
  );

  const loadQuotes = useCallback(async () => {
    try {
      setError(null);
      setQuotes(await vigilantApi.listQuotes());
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Failed to load quotes`);
    }
  }, [t]);

  useEffect(() => {
    void loadQuotes();
  }, [loadQuotes]);

  const handleCreate = async () => {
    if (!name.trim() || lineItems.length === 0) {
      return;
    }

    try {
      setError(null);
      await vigilantApi.createQuote({
        name,
        currencyCode,
        discountPercent: Number(discountPercent) || 0,
        taxRatePercent: Number(taxRatePercent) || 0,
        lineItems,
      });
      setName('');
      await loadQuotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Failed to create quote`);
    }
  };

  const handleAddLine = () => {
    setLineItems((prev) => [
      ...prev,
      {
        name: 'Implementation Package',
        quantity: 1,
        unitPrice: 1500,
        discountPercent: 0,
      },
    ]);
  };

  const handleUpdateLine = (
    index: number,
    patch: Partial<QuoteLineItemInput>,
  ) => {
    setLineItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    );
  };

  return (
    <VigilantPageShell title={t`Quotes & PDFs`} Icon={IconFileText}>
      {error && <StyledVigilantError>{error}</StyledVigilantError>}
      <StyledVigilantCard>
        <strong>{t`Create Quote`}</strong>
        <StyledVigilantRow>
          <StyledVigilantInput
            placeholder={t`Quote title`}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <StyledVigilantInput
            placeholder={t`Currency`}
            value={currencyCode}
            onChange={(event) => setCurrencyCode(event.target.value)}
          />
          <StyledVigilantInput
            type="number"
            placeholder={t`Discount %`}
            value={discountPercent}
            onChange={(event) => setDiscountPercent(event.target.value)}
          />
          <StyledVigilantInput
            type="number"
            placeholder={t`Tax %`}
            value={taxRatePercent}
            onChange={(event) => setTaxRatePercent(event.target.value)}
          />
          <Button size="sm" onClick={handleAddLine}>
            {t`Add Line Item`}
          </Button>
          <Button
            variant="solid"
            color="blue"
            onClick={() => void handleCreate()}
          >
            {t`Save Quote`}
          </Button>
        </StyledVigilantRow>

        {lineItems.map((line, index) => (
          <StyledVigilantRow key={index}>
            <StyledVigilantInput
              placeholder={t`Line item`}
              value={line.name}
              onChange={(event) =>
                handleUpdateLine(index, { name: event.target.value })
              }
            />
            <StyledVigilantInput
              type="number"
              placeholder={t`Qty`}
              value={line.quantity}
              onChange={(event) =>
                handleUpdateLine(index, {
                  quantity: Number(event.target.value),
                })
              }
            />
            <StyledVigilantInput
              type="number"
              placeholder={t`Unit price`}
              value={line.unitPrice}
              onChange={(event) =>
                handleUpdateLine(index, {
                  unitPrice: Number(event.target.value),
                })
              }
            />
            <StyledVigilantInput
              type="number"
              placeholder={t`Disc %`}
              value={line.discountPercent}
              onChange={(event) =>
                handleUpdateLine(index, {
                  discountPercent: Number(event.target.value),
                })
              }
            />
          </StyledVigilantRow>
        ))}

        <StyledVigilantBadge tone="accent">
          {t`Estimated Total`}: {currencyCode}{' '}
          {previewTotals.grandTotal.toFixed(2)}
        </StyledVigilantBadge>
      </StyledVigilantCard>

      <StyledVigilantCard>
        <StyledVigilantTable>
          <thead>
            <tr>
              <th>{t`Quote #`}</th>
              <th>{t`Name`}</th>
              <th>{t`Status`}</th>
              <th>{t`Grand Total`}</th>
              <th>{t`PDF`}</th>
            </tr>
          </thead>
          <tbody>
            {quotes.map((quote) => (
              <tr key={quote.id}>
                <td>{quote.quoteNumber}</td>
                <td>{quote.name}</td>
                <td>
                  <StyledVigilantSelect
                    value={quote.status}
                    onChange={(event) =>
                      void vigilantApi
                        .updateQuoteStatus(
                          quote.id,
                          event.target.value as QuoteStatus,
                        )
                        .then(loadQuotes)
                    }
                  >
                    <option value="DRAFT">{t`Draft`}</option>
                    <option value="NEEDS_REVIEW">{t`Needs Review`}</option>
                    <option value="APPROVED">{t`Approved`}</option>
                    <option value="PRESENTED">{t`Presented`}</option>
                    <option value="ACCEPTED">{t`Accepted`}</option>
                    <option value="REJECTED">{t`Rejected`}</option>
                  </StyledVigilantSelect>
                </td>
                <td>
                  {quote.currencyCode} {quote.grandTotal.toFixed(2)}
                </td>
                <td>
                  <Button
                    size="sm"
                    onClick={() =>
                      void vigilantApi.downloadQuotePdf(
                        quote.id,
                        quote.quoteNumber,
                      )
                    }
                  >
                    {t`Download PDF`}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </StyledVigilantTable>
      </StyledVigilantCard>
    </VigilantPageShell>
  );
};
