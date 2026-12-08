import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from 'node:crypto';

import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  type CurrencyRateRecord,
  type EncryptionPolicyRecord,
  type RoleHierarchyNodeRecord,
  type SecurityEventRecord,
  type SharingRuleRecord,
} from 'twenty-shared/types';
import { convertCurrencyAmount, isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import {
  VigilantCurrencyRateEntity,
  VigilantEncryptionPolicyEntity,
  VigilantRoleHierarchyNodeEntity,
  VigilantSecurityEventEntity,
  VigilantSharingRuleEntity,
} from 'src/engine/core-modules/vigilant/entities/vigilant-platform-analytics-security.entities';

const ENCRYPTION_PREFIX = 'v1:aes256gcm:';

@Injectable()
export class VigilantSecurityService {
  constructor(
    @InjectRepository(VigilantCurrencyRateEntity)
    private readonly currencyRateRepository: Repository<VigilantCurrencyRateEntity>,
    @InjectRepository(VigilantRoleHierarchyNodeEntity)
    private readonly roleHierarchyRepository: Repository<VigilantRoleHierarchyNodeEntity>,
    @InjectRepository(VigilantSharingRuleEntity)
    private readonly sharingRuleRepository: Repository<VigilantSharingRuleEntity>,
    @InjectRepository(VigilantSecurityEventEntity)
    private readonly securityEventRepository: Repository<VigilantSecurityEventEntity>,
    @InjectRepository(VigilantEncryptionPolicyEntity)
    private readonly encryptionPolicyRepository: Repository<VigilantEncryptionPolicyEntity>,
    private readonly twentyConfigService: TwentyConfigService,
  ) {}

  async listCurrencyRates(workspaceId: string): Promise<CurrencyRateRecord[]> {
    const rates = await this.currencyRateRepository.find({
      where: { workspaceId },
      order: { isBaseCurrency: 'DESC', currencyCode: 'ASC' },
    });

    return rates.map((rate) => ({
      ...rate,
      updatedAt: rate.updatedAt.toISOString(),
    }));
  }

  async upsertCurrencyRate(
    workspaceId: string,
    input: {
      currencyCode: string;
      rateToBase: number;
      isBaseCurrency?: boolean;
    },
  ): Promise<CurrencyRateRecord> {
    const code = input.currencyCode.trim().toUpperCase();

    if (input.rateToBase <= 0) {
      throw new BadRequestException('Exchange rate must be positive');
    }

    if (input.isBaseCurrency) {
      await this.currencyRateRepository.update(
        { workspaceId },
        { isBaseCurrency: false },
      );
    }

    const existing = await this.currencyRateRepository.findOne({
      where: { workspaceId, currencyCode: code },
    });
    const entity =
      existing ??
      this.currencyRateRepository.create({
        workspaceId,
        currencyCode: code,
      });

    entity.isBaseCurrency = Boolean(input.isBaseCurrency);
    entity.rateToBase = input.isBaseCurrency ? 1 : Number(input.rateToBase);
    entity.isActive = true;

    const saved = await this.currencyRateRepository.save(entity);

    return {
      ...saved,
      updatedAt: saved.updatedAt.toISOString(),
    };
  }

  async convertWorkspaceCurrency(
    workspaceId: string,
    input: {
      amount: number;
      fromCurrency: string;
      toCurrency: string;
    },
  ): Promise<{ convertedAmount: number; fromRate: number; toRate: number }> {
    const rates = await this.currencyRateRepository.find({
      where: { workspaceId, isActive: true },
    });
    const rateMap = new Map(
      rates.map((item) => [item.currencyCode.toUpperCase(), item.rateToBase]),
    );
    const fromRate = rateMap.get(input.fromCurrency.toUpperCase()) ?? 1;
    const toRate = rateMap.get(input.toCurrency.toUpperCase()) ?? 1;

    return {
      convertedAmount: convertCurrencyAmount({
        amount: input.amount,
        fromRateToBase: fromRate,
        toRateToBase: toRate,
      }),
      fromRate,
      toRate,
    };
  }

  async listRoleHierarchy(
    workspaceId: string,
  ): Promise<RoleHierarchyNodeRecord[]> {
    return this.roleHierarchyRepository.find({ where: { workspaceId } });
  }

  async upsertRoleHierarchyNode(
    workspaceId: string,
    input: {
      roleId: string;
      roleLabel: string;
      parentRoleId?: string | null;
    },
  ): Promise<RoleHierarchyNodeRecord> {
    if (input.parentRoleId === input.roleId) {
      throw new BadRequestException('Role cannot be its own parent');
    }

    const existing = await this.roleHierarchyRepository.findOne({
      where: { workspaceId, roleId: input.roleId },
    });
    const entity =
      existing ??
      this.roleHierarchyRepository.create({
        workspaceId,
        roleId: input.roleId,
      });

    entity.roleLabel = input.roleLabel.trim();
    entity.parentRoleId = input.parentRoleId ?? null;

    return this.roleHierarchyRepository.save(entity);
  }

  async resolveEffectiveRoleIds(
    workspaceId: string,
    rootRoleId: string,
    objectName?: string,
  ): Promise<{
    subordinateRoleIds: string[];
    sharedAccessByRoleId: Record<string, 'READ' | 'READ_WRITE'>;
  }> {
    const [nodes, sharingRules] = await Promise.all([
      this.roleHierarchyRepository.find({ where: { workspaceId } }),
      this.sharingRuleRepository.find({
        where: { workspaceId, isActive: true },
      }),
    ]);

    const childrenByParent = new Map<string, string[]>();

    for (const node of nodes) {
      if (!node.parentRoleId) {
        continue;
      }

      const list = childrenByParent.get(node.parentRoleId) ?? [];

      list.push(node.roleId);
      childrenByParent.set(node.parentRoleId, list);
    }

    const visited = new Set<string>([rootRoleId]);
    const queue = [rootRoleId];

    while (queue.length > 0) {
      const current = queue.shift()!;

      for (const childId of childrenByParent.get(current) ?? []) {
        if (!visited.has(childId)) {
          visited.add(childId);
          queue.push(childId);
        }
      }
    }

    const sharedAccessByRoleId: Record<string, 'READ' | 'READ_WRITE'> = {};

    for (const rule of sharingRules) {
      if (objectName && rule.objectName !== objectName) {
        continue;
      }

      if (visited.has(rule.targetRoleId)) {
        const previous = sharedAccessByRoleId[rule.sourceRoleId];

        sharedAccessByRoleId[rule.sourceRoleId] =
          previous === 'READ_WRITE' || rule.accessLevel === 'READ_WRITE'
            ? 'READ_WRITE'
            : 'READ';
      }
    }

    return {
      subordinateRoleIds: Array.from(visited),
      sharedAccessByRoleId,
    };
  }

  async listSharingRules(workspaceId: string): Promise<SharingRuleRecord[]> {
    return this.sharingRuleRepository.find({ where: { workspaceId } });
  }

  async createSharingRule(
    workspaceId: string,
    input: {
      name: string;
      objectName: string;
      sourceRoleId: string;
      targetRoleId: string;
      accessLevel?: 'READ' | 'READ_WRITE';
    },
  ): Promise<SharingRuleRecord> {
    const rule = this.sharingRuleRepository.create({
      workspaceId,
      name: input.name.trim(),
      objectName: input.objectName.trim(),
      sourceRoleId: input.sourceRoleId.trim(),
      targetRoleId: input.targetRoleId.trim(),
      accessLevel: input.accessLevel ?? 'READ',
      isActive: true,
    });

    return this.sharingRuleRepository.save(rule);
  }

  async listEncryptionPolicies(
    workspaceId: string,
  ): Promise<EncryptionPolicyRecord[]> {
    return this.encryptionPolicyRepository.find({ where: { workspaceId } });
  }

  async createEncryptionPolicy(
    workspaceId: string,
    input: {
      objectName: string;
      fieldName: string;
      maskMode?: 'LAST_4' | 'FULL_MASK';
    },
  ): Promise<EncryptionPolicyRecord> {
    const policy = this.encryptionPolicyRepository.create({
      workspaceId,
      objectName: input.objectName.trim(),
      fieldName: input.fieldName.trim(),
      algorithm: 'AES-256-GCM',
      maskMode: input.maskMode ?? 'LAST_4',
      isActive: true,
    });

    const saved = await this.encryptionPolicyRepository.save(policy);

    await this.logSecurityEvent(workspaceId, {
      eventType: 'ENCRYPTION_POLICY_CREATED',
      resourceName: `${saved.objectName}.${saved.fieldName}`,
      severity: 'INFO',
      details: { algorithm: saved.algorithm, maskMode: saved.maskMode },
    });

    return saved;
  }

  encryptFieldValue(workspaceId: string, plaintext: string): string {
    const key = this.deriveWorkspaceEncryptionKey(workspaceId);
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();

    return `${ENCRYPTION_PREFIX}${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
  }

  decryptFieldValue(workspaceId: string, ciphertext: string): string {
    if (!ciphertext.startsWith(ENCRYPTION_PREFIX)) {
      return ciphertext;
    }

    const payload = ciphertext.slice(ENCRYPTION_PREFIX.length);
    const [ivB64, tagB64, dataB64] = payload.split(':');

    if (!ivB64 || !tagB64 || !dataB64) {
      throw new BadRequestException('Invalid encrypted payload format');
    }

    const key = this.deriveWorkspaceEncryptionKey(workspaceId);
    const decipher = createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(ivB64, 'base64'),
    );

    decipher.setAuthTag(Buffer.from(tagB64, 'base64'));

    return Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64')),
      decipher.final(),
    ]).toString('utf8');
  }

  maskSensitiveValue(
    plaintext: string,
    mode: 'LAST_4' | 'FULL_MASK' = 'LAST_4',
  ): string {
    if (mode === 'FULL_MASK' || plaintext.length <= 4) {
      return '••••••••';
    }

    return `${'•'.repeat(Math.max(4, plaintext.length - 4))}${plaintext.slice(-4)}`;
  }

  async logSecurityEvent(
    workspaceId: string,
    input: {
      eventType: string;
      actorEmail?: string | null;
      resourceName?: string | null;
      severity?: 'INFO' | 'WARNING' | 'CRITICAL';
      details?: Record<string, unknown>;
    },
  ): Promise<SecurityEventRecord> {
    const event = this.securityEventRepository.create({
      workspaceId,
      eventType: input.eventType,
      actorEmail: input.actorEmail ?? null,
      resourceName: input.resourceName ?? null,
      severity: input.severity ?? 'INFO',
      details: input.details ?? {},
    });

    const saved = await this.securityEventRepository.save(event);

    return {
      ...saved,
      createdAt: saved.createdAt.toISOString(),
    };
  }

  async listSecurityEvents(
    workspaceId: string,
    severity?: 'INFO' | 'WARNING' | 'CRITICAL',
  ): Promise<SecurityEventRecord[]> {
    const events = await this.securityEventRepository.find({
      where: isDefined(severity) ? { workspaceId, severity } : { workspaceId },
      order: { createdAt: 'DESC' },
      take: 200,
    });

    return events.map((event) => ({
      ...event,
      createdAt: event.createdAt.toISOString(),
    }));
  }

  private deriveWorkspaceEncryptionKey(workspaceId: string): Buffer {
    const appSecret =
      this.twentyConfigService.get('APP_SECRET') ||
      'vigilant-shield-default-key';

    return scryptSync(appSecret, `vigilant-shield:${workspaceId}`, 32);
  }
}
