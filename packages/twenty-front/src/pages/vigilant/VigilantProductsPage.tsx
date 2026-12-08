import { vigilantApi } from '@/vigilant/api/vigilantApiClient';
import {
  StyledVigilantBadge,
  StyledVigilantCard,
  StyledVigilantError,
  StyledVigilantGrid,
  StyledVigilantInput,
  StyledVigilantRow,
  StyledVigilantSelect,
  StyledVigilantTable,
  VigilantPageShell,
} from '@/vigilant/components/VigilantPageShell';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useEffect, useState } from 'react';
import {
  type PriceBookEntryRecord,
  type PriceBookRecord,
  type ProductRecord,
} from 'twenty-shared/types';
import { IconBox } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const VigilantProductsPage = () => {
  const { t } = useLingui();
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [priceBooks, setPriceBooks] = useState<PriceBookRecord[]>([]);
  const [selectedBookId, setSelectedBookId] = useState('');
  const [entries, setEntries] = useState<PriceBookEntryRecord[]>([]);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('99');
  const [bookName, setBookName] = useState('');
  const [entryProductId, setEntryProductId] = useState('');
  const [entryPrice, setEntryPrice] = useState('89');
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setError(null);
      const [prods, books] = await Promise.all([
        vigilantApi.listProducts(),
        vigilantApi.listPriceBooks(),
      ]);

      setProducts(prods);
      setPriceBooks(books);
      if (!selectedBookId && books[0]) {
        setSelectedBookId(books[0].id);
      }
      if (!entryProductId && prods[0]) {
        setEntryProductId(prods[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Failed to load products`);
    }
  }, [entryProductId, selectedBookId, t]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!selectedBookId) {
      setEntries([]);

      return;
    }

    vigilantApi
      .listPriceBookEntries(selectedBookId)
      .then(setEntries)
      .catch(() => setEntries([]));
  }, [selectedBookId]);

  const handleCreateProduct = async () => {
    if (!name.trim() || !sku.trim()) {
      return;
    }

    await vigilantApi.createProduct({
      name,
      sku,
      defaultUnitPrice: Number(price) || 0,
    });
    setName('');
    setSku('');
    await loadAll();
  };

  const handleCreatePriceBook = async () => {
    if (!bookName.trim()) {
      return;
    }

    const created = await vigilantApi.createPriceBook({ name: bookName });

    setBookName('');
    setSelectedBookId(created.id);
    await loadAll();
  };

  const handleAddEntry = async () => {
    if (!selectedBookId || !entryProductId) {
      return;
    }

    await vigilantApi.upsertPriceBookEntry(selectedBookId, {
      productId: entryProductId,
      unitPrice: Number(entryPrice) || 0,
    });
    setEntries(await vigilantApi.listPriceBookEntries(selectedBookId));
  };

  return (
    <VigilantPageShell title={t`Products & Price Books`} Icon={IconBox}>
      {error && <StyledVigilantError>{error}</StyledVigilantError>}
      <StyledVigilantGrid>
        <StyledVigilantCard>
          <strong>{t`Add Product`}</strong>
          <StyledVigilantRow>
            <StyledVigilantInput
              placeholder={t`Product name`}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <StyledVigilantInput
              placeholder={t`SKU`}
              value={sku}
              onChange={(event) => setSku(event.target.value)}
            />
            <StyledVigilantInput
              type="number"
              placeholder={t`Unit price`}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
            />
            <Button
              variant="solid"
              color="blue"
              onClick={() => void handleCreateProduct()}
            >
              {t`Create Product`}
            </Button>
          </StyledVigilantRow>
          <StyledVigilantTable>
            <thead>
              <tr>
                <th>{t`SKU`}</th>
                <th>{t`Name`}</th>
                <th>{t`List Price`}</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>{product.sku}</td>
                  <td>{product.name}</td>
                  <td>
                    {product.currencyCode} {product.defaultUnitPrice.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </StyledVigilantTable>
        </StyledVigilantCard>

        <StyledVigilantCard>
          <strong>{t`Price Books`}</strong>
          <StyledVigilantRow>
            <StyledVigilantInput
              placeholder={t`Price book name`}
              value={bookName}
              onChange={(event) => setBookName(event.target.value)}
            />
            <Button
              variant="solid"
              color="blue"
              onClick={() => void handleCreatePriceBook()}
            >
              {t`Add Price Book`}
            </Button>
          </StyledVigilantRow>

          <StyledVigilantRow>
            <StyledVigilantSelect
              value={selectedBookId}
              onChange={(event) => setSelectedBookId(event.target.value)}
            >
              <option value="">{t`Select price book`}</option>
              {priceBooks.map((book) => (
                <option key={book.id} value={book.id}>
                  {book.name} ({book.currencyCode})
                </option>
              ))}
            </StyledVigilantSelect>
            <StyledVigilantSelect
              value={entryProductId}
              onChange={(event) => setEntryProductId(event.target.value)}
            >
              <option value="">{t`Select product`}</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </StyledVigilantSelect>
            <StyledVigilantInput
              type="number"
              value={entryPrice}
              onChange={(event) => setEntryPrice(event.target.value)}
            />
            <Button size="sm" onClick={() => void handleAddEntry()}>
              {t`Set Entry Price`}
            </Button>
          </StyledVigilantRow>

          <StyledVigilantTable>
            <thead>
              <tr>
                <th>{t`Product`}</th>
                <th>{t`SKU`}</th>
                <th>{t`Book Price`}</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.productName ?? entry.productId}</td>
                  <td>{entry.productSku ?? '—'}</td>
                  <td>
                    <StyledVigilantBadge tone="accent">
                      {entry.currencyCode} {entry.unitPrice.toFixed(2)}
                    </StyledVigilantBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </StyledVigilantTable>
        </StyledVigilantCard>
      </StyledVigilantGrid>
    </VigilantPageShell>
  );
};
