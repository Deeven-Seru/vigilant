import { renderToBuffer } from '@react-pdf/renderer';
import { type QuoteRecord } from 'twenty-shared/types';

import { buildQuotePdfDocumentElement } from 'src/engine/core-modules/vigilant/pdf/quote-pdf-document';

export const renderQuoteToPdfBuffer = (
  quote: QuoteRecord,
  workspaceName: string,
): Promise<Buffer> =>
  renderToBuffer(buildQuotePdfDocumentElement(quote, workspaceName));
