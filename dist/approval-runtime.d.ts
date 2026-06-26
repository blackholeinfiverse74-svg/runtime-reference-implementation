import { ApprovalRequest } from './types.js';
import { Runtime } from './runtime.js';
import { Orchestrator } from './orchestrator.js';
import { StateEngine } from './state-engine.js';
/**
 * ApprovalDecision - represents a human approval decision
 */
export interface ApprovalDecision {
    requestId: string;
    approved: boolean;
    reason?: string;
    decidedBy?: string;
    decidedAt: number;
}
/**
 * HumanApprovalRuntime - manages human approval workflows
 */
export declare class HumanApprovalRuntime {
    private runtime;
    private orchestrator;
    private stateEngine;
    private approvalRequests;
    private approvalTimeouts;
    private auditLog;
    constructor(runtime: Runtime, orchestrator: Orchestrator, stateEngine: StateEngine);
    /**
     * Request approval to proceed with a step
     */
    requestApproval(taskId: string, recordId: string, stepId: string, message: string, timeoutSeconds?: number): ApprovalRequest;
    /**
     * Approve a request
     */
    approve(requestId: string, decidedBy?: string, reason?: string): Promise<void>;
    /**
     * Reject a request
     */
    reject(requestId: string, reason: string, decidedBy?: string): Promise<void>;
    /**
     * Handle approval timeout
     */
    private handleApprovalTimeout;
    /**
     * Get pending approval requests
     */
    getPendingApprovals(): ApprovalRequest[];
    /**
     * Get approval request
     */
    getApprovalRequest(requestId: string): ApprovalRequest | undefined;
    /**
     * Get all approval requests
     */
    getAllApprovalRequests(): ApprovalRequest[];
    /**
     * Get approval requests for an execution
     */
    getApprovalRequestsByExecution(recordId: string): ApprovalRequest[];
    /**
     * Get audit log
     */
    getAuditLog(filters?: {
        recordId?: string;
        requestId?: string;
        type?: string;
        startTime?: number;
        endTime?: number;
    }): ApprovalAuditEntry[];
    /**
     * Export approval workflow evidence
     */
    exportApprovalEvidence(recordId: string): ApprovalWorkflowEvidence;
    /**
     * Calculate average time to decision
     */
    private calculateAverageDecisionTime;
    /**
     * Cleanup
     */
    cleanup(): Promise<void>;
}
/**
 * Approval audit entry
 */
export interface ApprovalAuditEntry {
    timestamp: number;
    type: 'approval_requested' | 'approval_approved' | 'approval_rejected' | 'approval_timeout';
    recordId: string;
    requestId: string;
    message: string;
    requestedBy: string;
}
/**
 * Approval workflow evidence
 */
export interface ApprovalWorkflowEvidence {
    recordId: string;
    executionStatus: string;
    startTime: number;
    endTime?: number;
    approvalRequests: ApprovalRequest[];
    auditLog: ApprovalAuditEntry[];
    summary: {
        totalApprovalRequests: number;
        approvedRequests: number;
        rejectedRequests: number;
        pendingRequests: number;
        averageDecisionTime: number;
    };
}
//# sourceMappingURL=approval-runtime.d.ts.map