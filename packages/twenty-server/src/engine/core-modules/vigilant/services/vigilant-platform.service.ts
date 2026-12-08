import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  type ApprovalProcessRecord,
  type ApprovalRequestRecord,
  type RecordTypeRecord,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import {
  VigilantApprovalProcessEntity,
  VigilantApprovalRequestEntity,
  VigilantRecordTypeEntity,
} from 'src/engine/core-modules/vigilant/entities/vigilant-platform-analytics-security.entities';

@Injectable()
export class VigilantPlatformService {
  constructor(
    @InjectRepository(VigilantApprovalProcessEntity)
    private readonly approvalProcessRepository: Repository<VigilantApprovalProcessEntity>,
    @InjectRepository(VigilantApprovalRequestEntity)
    private readonly approvalRequestRepository: Repository<VigilantApprovalRequestEntity>,
    @InjectRepository(VigilantRecordTypeEntity)
    private readonly recordTypeRepository: Repository<VigilantRecordTypeEntity>,
  ) {}

  async listApprovalProcesses(
    workspaceId: string,
  ): Promise<ApprovalProcessRecord[]> {
    return this.approvalProcessRepository.find({
      where: { workspaceId },
      order: { createdAt: 'DESC' },
    });
  }

  async createApprovalProcess(
    workspaceId: string,
    input: {
      name: string;
      targetObjectName: string;
      entryCriteriaDescription?: string | null;
      minAmountThreshold?: number | null;
      approverIds: string[];
      requireAllApprovers?: boolean;
    },
  ): Promise<ApprovalProcessRecord> {
    if (input.approverIds.length === 0) {
      throw new BadRequestException('At least one approver is required');
    }

    const entity = this.approvalProcessRepository.create({
      workspaceId,
      name: input.name.trim(),
      targetObjectName: input.targetObjectName.trim(),
      entryCriteriaDescription: input.entryCriteriaDescription ?? null,
      minAmountThreshold:
        input.minAmountThreshold !== undefined
          ? input.minAmountThreshold
          : null,
      approverIds: input.approverIds,
      requireAllApprovers: input.requireAllApprovers ?? true,
      isActive: true,
    });

    return this.approvalProcessRepository.save(entity);
  }

  async listApprovalRequests(
    workspaceId: string,
  ): Promise<ApprovalRequestRecord[]> {
    const [requests, processes] = await Promise.all([
      this.approvalRequestRepository.find({
        where: { workspaceId },
        order: { createdAt: 'DESC' },
      }),
      this.approvalProcessRepository.find({ where: { workspaceId } }),
    ]);

    const processNameById = new Map(
      processes.map((process) => [process.id, process.name]),
    );

    return requests.map((request) =>
      this.toApprovalRequestRecord(
        request,
        processNameById.get(request.processId),
      ),
    );
  }

  async submitApprovalRequest(
    workspaceId: string,
    input: {
      processId: string;
      targetRecordId: string;
      targetRecordLabel: string;
      recordAmount?: number;
      submittedByMemberId?: string | null;
    },
  ): Promise<ApprovalRequestRecord> {
    const process = await this.approvalProcessRepository.findOne({
      where: { id: input.processId, workspaceId },
    });

    if (!isDefined(process)) {
      throw new NotFoundException(
        `Approval process ${input.processId} not found`,
      );
    }

    if (
      isDefined(process.minAmountThreshold) &&
      (input.recordAmount ?? 0) < process.minAmountThreshold
    ) {
      throw new BadRequestException(
        `Record amount must be at least ${process.minAmountThreshold} to enter ${process.name}`,
      );
    }

    const request = this.approvalRequestRepository.create({
      workspaceId,
      processId: process.id,
      targetObjectName: process.targetObjectName,
      targetRecordId: input.targetRecordId,
      targetRecordLabel: input.targetRecordLabel.trim(),
      submittedByMemberId: input.submittedByMemberId ?? null,
      currentStepIndex: 0,
      currentApproverId: process.approverIds[0] ?? null,
      status: 'PENDING',
      comments: null,
      decidedAt: null,
    });

    const saved = await this.approvalRequestRepository.save(request);

    return this.toApprovalRequestRecord(saved, process.name);
  }

  async decideApprovalRequest(
    workspaceId: string,
    requestId: string,
    input: {
      decision: 'APPROVE' | 'REJECT' | 'RECALL';
      comments?: string | null;
    },
  ): Promise<ApprovalRequestRecord> {
    const request = await this.approvalRequestRepository.findOne({
      where: { id: requestId, workspaceId },
    });

    if (!isDefined(request)) {
      throw new NotFoundException(`Approval request ${requestId} not found`);
    }

    if (request.status !== 'PENDING') {
      throw new BadRequestException(
        `Approval request is already ${request.status}`,
      );
    }

    const process = await this.approvalProcessRepository.findOne({
      where: { id: request.processId, workspaceId },
    });

    request.comments = input.comments ?? request.comments;

    if (input.decision === 'REJECT') {
      request.status = 'REJECTED';
      request.decidedAt = new Date();
    } else if (input.decision === 'RECALL') {
      request.status = 'RECALLED';
      request.decidedAt = new Date();
    } else {
      const nextStepIndex = request.currentStepIndex + 1;
      const shouldAdvanceStep =
        Boolean(process?.requireAllApprovers) &&
        isDefined(process) &&
        nextStepIndex < process.approverIds.length;

      if (shouldAdvanceStep && isDefined(process)) {
        request.currentStepIndex = nextStepIndex;
        request.currentApproverId = process.approverIds[nextStepIndex] ?? null;
      } else {
        request.status = 'APPROVED';
        request.decidedAt = new Date();
      }
    }

    const saved = await this.approvalRequestRepository.save(request);

    return this.toApprovalRequestRecord(saved, process?.name);
  }

  async listRecordTypes(
    workspaceId: string,
    objectName?: string,
  ): Promise<RecordTypeRecord[]> {
    const where = objectName ? { workspaceId, objectName } : { workspaceId };

    return this.recordTypeRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async createRecordType(
    workspaceId: string,
    input: {
      objectName: string;
      name: string;
      developerName?: string;
      description?: string | null;
      allowedStageValues: string[];
      defaultStageValue?: string | null;
      isDefault?: boolean;
    },
  ): Promise<RecordTypeRecord> {
    const developerName =
      input.developerName?.trim() ||
      input.name
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_');

    if (input.isDefault) {
      await this.recordTypeRepository.update(
        { workspaceId, objectName: input.objectName.trim() },
        { isDefault: false },
      );
    }

    const entity = this.recordTypeRepository.create({
      workspaceId,
      objectName: input.objectName.trim(),
      name: input.name.trim(),
      developerName,
      description: input.description ?? null,
      allowedStageValues: input.allowedStageValues,
      defaultStageValue:
        input.defaultStageValue ?? input.allowedStageValues[0] ?? null,
      isDefault: Boolean(input.isDefault),
      isActive: true,
    });

    return this.recordTypeRepository.save(entity);
  }

  async validateStageForRecordType(
    workspaceId: string,
    recordTypeId: string,
    stageValue: string,
  ): Promise<{ valid: boolean; allowedValues: string[] }> {
    const recordType = await this.recordTypeRepository.findOne({
      where: { id: recordTypeId, workspaceId },
    });

    if (!isDefined(recordType)) {
      throw new NotFoundException(`Record type ${recordTypeId} not found`);
    }

    if (recordType.allowedStageValues.length === 0) {
      return { valid: true, allowedValues: [] };
    }

    return {
      valid: recordType.allowedStageValues.includes(stageValue),
      allowedValues: recordType.allowedStageValues,
    };
  }

  private toApprovalRequestRecord = (
    entity: VigilantApprovalRequestEntity,
    processName?: string,
  ): ApprovalRequestRecord => ({
    id: entity.id,
    workspaceId: entity.workspaceId,
    processId: entity.processId,
    processName,
    targetObjectName: entity.targetObjectName,
    targetRecordId: entity.targetRecordId,
    targetRecordLabel: entity.targetRecordLabel,
    submittedByMemberId: entity.submittedByMemberId,
    currentStepIndex: entity.currentStepIndex,
    currentApproverId: entity.currentApproverId,
    status: entity.status,
    comments: entity.comments,
    decidedAt: entity.decidedAt ? entity.decidedAt.toISOString() : null,
    createdAt: entity.createdAt.toISOString(),
  });
}
