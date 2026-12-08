import { vigilantApi } from '@/vigilant/api/vigilantApiClient';
import {
  StyledVigilantBadge,
  StyledVigilantCard,
  StyledVigilantError,
  StyledVigilantInput,
  StyledVigilantRow,
  StyledVigilantTable,
  VigilantPageShell,
} from '@/vigilant/components/VigilantPageShell';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useEffect, useState } from 'react';
import { type CurrencyRateRecord } from 'twenty-shared/types';
import { IconCurrencyDollar } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const SettingsVigilantCurrencies = () => {
  const { t } = useLingui();
  const [rates, setRates] = useState<CurrencyRateRecord[]>([]);
  const [currencyCode, setCurrencyCode] = useState('EUR');
  const [rateToBase, setRateToBase] = useState('0.92');
  const [amount, setAmount] = useState('100');
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('EUR');
  const [converted, setConverted] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRates = useCallback(async () => {
    try {
      setError(null);
      setRates(await vigilantApi.listCurrencies());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t`Failed to load currencies`,
      );
    }
  }, [t]);

  useEffect(() => {
    void loadRates();
  }, [loadRates]);

  return (
    <VigilantPageShell
      title={t`Multi-Currency & Exchange Rates`}
      Icon={IconCurrencyDollar}
    >
      {error && <StyledVigilantError>{error}</StyledVigilantError>}
      <StyledVigilantCard>
        <strong>{t`Add or Update Exchange Rate`}</strong>
        <StyledVigilantRow>
          <StyledVigilantInput
            placeholder={t`Currency code (e.g. EUR)`}
            value={currencyCode}
            onChange={(event) => setCurrencyCode(event.target.value)}
          />
          <StyledVigilantInput
            type="number"
            placeholder={t`Rate to base`}
            value={rateToBase}
            onChange={(event) => setRateToBase(event.target.value)}
          />
          <Button
            variant="solid"
            color="blue"
            onClick={() =>
              void vigilantApi
                .upsertCurrency({
                  currencyCode,
                  rateToBase: Number(rateToBase) || 1,
                })
                .then(loadRates)
            }
          >
            {t`Save Rate`}
          </Button>
          <Button
            size="sm"
            onClick={() =>
              void vigilantApi
                .upsertCurrency({
                  currencyCode,
                  rateToBase: 1,
                  isBaseCurrency: true,
                })
                .then(loadRates)
            }
          >
            {t`Set as Base`}
          </Button>
        </StyledVigilantRow>
      </StyledVigilantCard>

      <StyledVigilantCard>
        <strong>{t`Currency Converter`}</strong>
        <StyledVigilantRow>
          <StyledVigilantInput
            type="number"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
          <StyledVigilantInput
            value={fromCurrency}
            onChange={(event) => setFromCurrency(event.target.value)}
          />
          <span>→</span>
          <StyledVigilantInput
            value={toCurrency}
            onChange={(event) => setToCurrency(event.target.value)}
          />
          <Button
            size="sm"
            onClick={() =>
              void vigilantApi
                .convertCurrency({
                  amount: Number(amount) || 0,
                  fromCurrency,
                  toCurrency,
                })
                .then((res) => setConverted(res.convertedAmount))
            }
          >
            {t`Convert`}
          </Button>
          {converted !== null && (
            <StyledVigilantBadge tone="accent">
              {converted} {toCurrency}
            </StyledVigilantBadge>
          )}
        </StyledVigilantRow>
      </StyledVigilantCard>

      <StyledVigilantCard>
        <StyledVigilantTable>
          <thead>
            <tr>
              <th>{t`Currency`}</th>
              <th>{t`Rate to Base`}</th>
              <th>{t`Role`}</th>
            </tr>
          </thead>
          <tbody>
            {rates.map((rate) => (
              <tr key={rate.id}>
                <td>{rate.currencyCode}</td>
                <td>{rate.rateToBase}</td>
                <td>
                  {rate.isBaseCurrency ? (
                    <StyledVigilantBadge tone="accent">
                      {t`Base Currency`}
                    </StyledVigilantBadge>
                  ) : (
                    t`Active`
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
