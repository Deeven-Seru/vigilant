import { createElement, type ReactElement } from 'react';

import {
  Document,
  type DocumentProps,
  Font,
  Page,
  StyleSheet,
  Text,
  View,
} from '@react-pdf/renderer';
import { type QuoteRecord } from 'twenty-shared/types';

import {
  LIBERATION_SANS_BOLD_BASE64,
  LIBERATION_SANS_REGULAR_BASE64,
} from 'src/engine/core-modules/dpa/pdf/fonts/liberation-sans.fonts';

// createElement (not JSX) is required because twenty-server's SWC config disables tsx.
const FONT_FAMILY = 'Liberation Sans';
let quoteFontsRegistered = false;

const registerQuoteFontsOnce = (): void => {
  if (quoteFontsRegistered) {
    return;
  }

  Font.register({
    family: FONT_FAMILY,
    fonts: [
      {
        src: `data:font/ttf;base64,${LIBERATION_SANS_REGULAR_BASE64}`,
        fontWeight: 'normal',
      },
      {
        src: `data:font/ttf;base64,${LIBERATION_SANS_BOLD_BASE64}`,
        fontWeight: 'bold',
      },
    ],
  });

  quoteFontsRegistered = true;
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 42,
    paddingBottom: 48,
    paddingHorizontal: 44,
    fontSize: 9.5,
    fontFamily: FONT_FAMILY,
    color: '#14151a',
    lineHeight: 1.45,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 2,
    borderBottomColor: '#FF7A26',
    paddingBottom: 14,
    marginBottom: 18,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#101114',
  },
  brandSubtitle: {
    fontSize: 8.5,
    color: '#5c5f6a',
    marginTop: 2,
  },
  quoteMeta: {
    textAlign: 'right',
  },
  quoteNumber: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 8,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#101114',
    color: '#ffffff',
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontWeight: 'bold',
    fontSize: 8.5,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.75,
    borderBottomColor: '#e2e4ea',
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  colName: { width: '42%' },
  colQty: { width: '12%', textAlign: 'right' },
  colPrice: { width: '16%', textAlign: 'right' },
  colDiscount: { width: '12%', textAlign: 'right' },
  colTotal: { width: '18%', textAlign: 'right' },
  totalsBox: {
    marginTop: 16,
    marginLeft: 'auto',
    width: '44%',
    borderTopWidth: 1,
    borderTopColor: '#d0d3dc',
    paddingTop: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2.5,
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1.5,
    borderTopColor: '#101114',
    marginTop: 4,
    paddingTop: 6,
    fontSize: 11,
    fontWeight: 'bold',
  },
  termsBox: {
    marginTop: 24,
    padding: 10,
    backgroundColor: '#f7f7f9',
    borderRadius: 4,
  },
  footer: {
    marginTop: 28,
    paddingTop: 10,
    borderTopWidth: 0.75,
    borderTopColor: '#e2e4ea',
    fontSize: 8,
    color: '#767a86',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

const formatMoney = (currencyCode: string, amount: number): string =>
  `${currencyCode} ${amount.toFixed(2)}`;

export const buildQuotePdfDocumentElement = (
  quote: QuoteRecord,
  workspaceName: string,
): ReactElement<DocumentProps> => {
  registerQuoteFontsOnce();

  return createElement(
    Document,
    { title: `Quote ${quote.quoteNumber} - ${quote.name}` },
    createElement(
      Page,
      { size: 'A4', style: styles.page },
      createElement(
        View,
        { style: styles.header },
        createElement(
          View,
          null,
          createElement(Text, { style: styles.brandTitle }, 'VIGILANT CRM'),
          createElement(
            Text,
            { style: styles.brandSubtitle },
            `Issued by ${workspaceName} • Built by Deeven Seru`,
          ),
        ),
        createElement(
          View,
          { style: styles.quoteMeta },
          createElement(
            Text,
            { style: styles.quoteNumber },
            `Quote #${quote.quoteNumber}`,
          ),
          createElement(Text, null, `Status: ${quote.status}`),
          quote.validUntil
            ? createElement(Text, null, `Valid Until: ${quote.validUntil}`)
            : null,
        ),
      ),
      createElement(Text, { style: styles.sectionTitle }, quote.name),
      createElement(
        View,
        { style: styles.tableHeader },
        createElement(Text, { style: styles.colName }, 'Item'),
        createElement(Text, { style: styles.colQty }, 'Qty'),
        createElement(Text, { style: styles.colPrice }, 'Unit Price'),
        createElement(Text, { style: styles.colDiscount }, 'Disc %'),
        createElement(Text, { style: styles.colTotal }, 'Line Total'),
      ),
      ...quote.lineItems.map((line) =>
        createElement(
          View,
          { key: line.id, style: styles.tableRow },
          createElement(
            View,
            { style: styles.colName },
            createElement(Text, { style: { fontWeight: 'bold' } }, line.name),
            line.description
              ? createElement(
                  Text,
                  { style: { fontSize: 8, color: '#5c5f6a' } },
                  line.description,
                )
              : null,
          ),
          createElement(Text, { style: styles.colQty }, String(line.quantity)),
          createElement(
            Text,
            { style: styles.colPrice },
            formatMoney(quote.currencyCode, line.unitPrice),
          ),
          createElement(
            Text,
            { style: styles.colDiscount },
            `${line.discountPercent}%`,
          ),
          createElement(
            Text,
            { style: styles.colTotal },
            formatMoney(quote.currencyCode, line.lineTotal),
          ),
        ),
      ),
      createElement(
        View,
        { style: styles.totalsBox },
        createElement(
          View,
          { style: styles.totalRow },
          createElement(Text, null, 'Subtotal'),
          createElement(
            Text,
            null,
            formatMoney(quote.currencyCode, quote.subtotal),
          ),
        ),
        createElement(
          View,
          { style: styles.totalRow },
          createElement(Text, null, `Discount (${quote.discountPercent}%)`),
          createElement(
            Text,
            null,
            `-${formatMoney(quote.currencyCode, quote.discountAmount)}`,
          ),
        ),
        createElement(
          View,
          { style: styles.totalRow },
          createElement(Text, null, `Tax (${quote.taxRatePercent}%)`),
          createElement(
            Text,
            null,
            formatMoney(quote.currencyCode, quote.taxAmount),
          ),
        ),
        createElement(
          View,
          { style: styles.grandTotalRow },
          createElement(Text, null, 'Grand Total'),
          createElement(
            Text,
            null,
            formatMoney(quote.currencyCode, quote.grandTotal),
          ),
        ),
      ),
      quote.terms
        ? createElement(
            View,
            { style: styles.termsBox },
            createElement(
              Text,
              { style: { fontWeight: 'bold', marginBottom: 4 } },
              'Terms & Conditions',
            ),
            createElement(Text, null, quote.terms),
          )
        : null,
      createElement(
        View,
        { style: styles.footer },
        createElement(Text, null, `Vigilant CRM • ${workspaceName}`),
        createElement(Text, null, `Quote ${quote.quoteNumber}`),
      ),
    ),
  );
};
