import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import {
  type ForecastCategory,
  type LeadRating,
  type LeadStatus,
  type QuoteStatus,
} from 'twenty-shared/types';

@Entity({ name: 'vigilantLead', schema: 'core' })
@Index('IDX_VIGILANT_LEAD_WORKSPACE', ['workspaceId'])
export class VigilantLeadEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column({ type: 'varchar', nullable: true })
  email: string | null;

  @Column({ type: 'varchar', nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', nullable: true })
  companyName: string | null;

  @Column({ type: 'varchar', nullable: true })
  title: string | null;

  @Column({ type: 'varchar', nullable: true })
  source: string | null;

  @Column({ type: 'varchar', default: 'NEW' })
  status: LeadStatus;

  @Column({ type: 'varchar', default: 'WARM' })
  rating: LeadRating;

  @Column({ type: 'integer', default: 50 })
  score: number;

  @Column({ type: 'varchar', default: 'USD' })
  currencyCode: string;

  @Column({ type: 'double precision', default: 0 })
  estimatedValue: number;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid', nullable: true })
  ownerMemberId: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  convertedAt: Date | null;

  @Column({ type: 'uuid', nullable: true })
  convertedCompanyId: string | null;

  @Column({ type: 'uuid', nullable: true })
  convertedPersonId: string | null;

  @Column({ type: 'uuid', nullable: true })
  convertedOpportunityId: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

@Entity({ name: 'vigilantProduct', schema: 'core' })
@Index('IDX_VIGILANT_PRODUCT_WORKSPACE', ['workspaceId'])
export class VigilantProductEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  name: string;

  @Column()
  sku: string;

  @Column({ type: 'varchar', nullable: true })
  category: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'double precision', default: 0 })
  defaultUnitPrice: number;

  @Column({ type: 'varchar', default: 'USD' })
  currencyCode: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

@Entity({ name: 'vigilantPriceBook', schema: 'core' })
@Index('IDX_VIGILANT_PRICE_BOOK_WORKSPACE', ['workspaceId'])
export class VigilantPriceBookEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', default: 'USD' })
  currencyCode: string;

  @Column({ type: 'boolean', default: false })
  isStandard: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

@Entity({ name: 'vigilantPriceBookEntry', schema: 'core' })
@Index('IDX_VIGILANT_PRICE_BOOK_ENTRY_WORKSPACE', ['workspaceId'])
export class VigilantPriceBookEntryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column({ type: 'uuid' })
  priceBookId: string;

  @Column({ type: 'uuid' })
  productId: string;

  @Column({ type: 'double precision', default: 0 })
  unitPrice: number;

  @Column({ type: 'varchar', default: 'USD' })
  currencyCode: string;

  @Column({ type: 'boolean', default: false })
  useStandardPrice: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

@Entity({ name: 'vigilantQuote', schema: 'core' })
@Index('IDX_VIGILANT_QUOTE_WORKSPACE', ['workspaceId'])
export class VigilantQuoteEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  quoteNumber: string;

  @Column()
  name: string;

  @Column({ type: 'uuid', nullable: true })
  opportunityId: string | null;

  @Column({ type: 'uuid', nullable: true })
  companyId: string | null;

  @Column({ type: 'uuid', nullable: true })
  contactId: string | null;

  @Column({ type: 'uuid', nullable: true })
  priceBookId: string | null;

  @Column({ type: 'varchar', default: 'DRAFT' })
  status: QuoteStatus;

  @Column({ type: 'varchar', default: 'USD' })
  currencyCode: string;

  @Column({ type: 'double precision', default: 0 })
  discountPercent: number;

  @Column({ type: 'double precision', default: 0 })
  taxRatePercent: number;

  @Column({ type: 'double precision', default: 0 })
  subtotal: number;

  @Column({ type: 'double precision', default: 0 })
  discountAmount: number;

  @Column({ type: 'double precision', default: 0 })
  taxAmount: number;

  @Column({ type: 'double precision', default: 0 })
  grandTotal: number;

  @Column({ type: 'varchar', nullable: true })
  validUntil: string | null;

  @Column({ type: 'text', nullable: true })
  terms: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

@Entity({ name: 'vigilantQuoteLineItem', schema: 'core' })
@Index('IDX_VIGILANT_QUOTE_LINE_ITEM_QUOTE', ['quoteId'])
export class VigilantQuoteLineItemEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column({ type: 'uuid' })
  quoteId: string;

  @Column({ type: 'uuid', nullable: true })
  productId: string | null;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'double precision', default: 1 })
  quantity: number;

  @Column({ type: 'double precision', default: 0 })
  unitPrice: number;

  @Column({ type: 'double precision', default: 0 })
  discountPercent: number;

  @Column({ type: 'double precision', default: 0 })
  lineTotal: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}

@Entity({ name: 'vigilantForecastQuota', schema: 'core' })
@Index('IDX_VIGILANT_FORECAST_QUOTA_WORKSPACE', ['workspaceId'])
export class VigilantForecastQuotaEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  period: string;

  @Column()
  ownerMemberId: string;

  @Column()
  ownerName: string;

  @Column({ type: 'double precision', default: 0 })
  quotaAmount: number;

  @Column({ type: 'varchar', default: 'USD' })
  currencyCode: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

@Entity({ name: 'vigilantForecastOverride', schema: 'core' })
@Index('IDX_VIGILANT_FORECAST_OVERRIDE_WORKSPACE', ['workspaceId'])
export class VigilantForecastOverrideEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  workspaceId: string;

  @Column()
  period: string;

  @Column()
  ownerMemberId: string;

  @Column({ type: 'varchar' })
  category: ForecastCategory;

  @Column({ type: 'double precision', default: 0 })
  adjustedAmount: number;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @Column({ type: 'varchar', nullable: true })
  updatedByMemberId: string | null;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
