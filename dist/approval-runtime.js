import { generateApprovalId } from './utils.js';
/**
 * HumanApprovalRuntime - manages human approval workflows
 */
export class HumanApprovalRuntime {
    constructor(runtime, orchestrator, stateEngine) {
        this.approvalRequests = new Map();
        this.approvalTimeouts = new Map();
        this.auditLog = [];
        this.runtime = runtime;
        this.orchestrator = orchestrator;
        this.stateEngine = stateEngine;
        console.log('[HumanApprovalRuntime] Initialized');
    }
    /**
     * Request approval to proceed with a step
     */
    requestApproval(taskId, recordId, stepId, message, timeoutSeconds = 300) {
        const record = this.runtime.getExecutionRecord(recordId);
        if (!record) {
            throw new Error(`Record '${recordId}' not found`);
        }
        const requestId = generateApprovalId();
        const request = {
            id: requestId,
            taskId,
            recordId,
            stepId,
            message,
            createdAt: Date.now(),
        };
        this.approvalRequests.set(requestId, request);
        // Pause execution
        this.orchestrator.pauseExecution(recordId);
        this.stateEngine.transitionState(recordId, 'waiting_approval', {
            approvalRequestId: requestId,
            message,
        });
        // Log audit event
        this.auditLog.push({
            timestamp: Date.now(),
            type: 'approval_requested',
            recordId,
            requestId,
            message,
            requestedBy: 'system',
        });
        console.log(`[HumanApprovalRuntime] Approval requested: ${requestId}`);
        // Set timeout
        const timeoutHandle = setTimeout(() => {
            if (!request.decidedAt) {
                this.handleApprovalTimeout(requestId);
            }
        }, timeoutSeconds * 1000);
        this.approvalTimeouts.set(requestId, timeoutHandle);
        return request;
    }
    /**
     * Approve a request
     */
    async approve(requestId, decidedBy, reason) {
        const request = this.approvalRequests.get(requestId);
        if (!request) {
            throw new Error(`Approval request '${requestId}' not found`);
        }
        if (request.decidedAt) {
            throw new Error(`Request '${requestId}' already decided`);
        }
        // Record decision
        request.approved = true;
        request.decidedBy = decidedBy;
        request.decidedAt = Date.now();
        // Clear timeout
        const timeout = this.approvalTimeouts.get(requestId);
        if (timeout) {
            clearTimeout(timeout);
            this.approvalTimeouts.delete(requestId);
        }
        // Log audit event
        this.auditLog.push({
            timestamp: Date.now(),
            type: 'approval_approved',
            recordId: request.recordId,
            requestId,
            message: reason || 'Approved',
            requestedBy: decidedBy || 'unknown',
        });
        console.log(`[HumanApprovalRuntime] Approval granted: ${requestId}`);
        // Resume execution
        this.orchestrator.resumeExecution(request.recordId);
        this.stateEngine.transitionState(request.recordId, 'running', {
            approvalDecision: 'approved',
            approvalRequestId: requestId,
            decidedAt: Date.now(),
        });
    }
    /**
     * Reject a request
     */
    async reject(requestId, reason, decidedBy) {
        const request = this.approvalRequests.get(requestId);
        if (!request) {
            throw new Error(`Approval request '${requestId}' not found`);
        }
        if (request.decidedAt) {
            throw new Error(`Request '${requestId}' already decided`);
        }
        // Record decision
        request.approved = false;
        request.rejectionReason = reason;
        request.decidedBy = decidedBy;
        request.decidedAt = Date.now();
        // Clear timeout
        const timeout = this.approvalTimeouts.get(requestId);
        if (timeout) {
            clearTimeout(timeout);
            this.approvalTimeouts.delete(requestId);
        }
        // Log audit event
        this.auditLog.push({
            timestamp: Date.now(),
            type: 'approval_rejected',
            recordId: request.recordId,
            requestId,
            message: reason,
            requestedBy: decidedBy || 'unknown',
        });
        console.log(`[HumanApprovalRuntime] Approval rejected: ${requestId}`);
        // Cancel execution
        this.orchestrator.cancelExecution(request.recordId);
        this.stateEngine.transitionState(request.recordId, 'cancelled', {
            reason: 'approval_rejected',
            approvalRequestId: requestId,
            rejectionReason: reason,
            decidedAt: Date.now(),
        });
    }
    /**
     * Handle approval timeout
     */
    handleApprovalTimeout(requestId) {
        const request = this.approvalRequests.get(requestId);
        if (!request || request.decidedAt) {
            return;
        }
        console.log(`[HumanApprovalRuntime] Approval request timed out: ${requestId}`);
        request.approved = false;
        request.rejectionReason = 'timeout';
        request.decidedAt = Date.now();
        // Log audit event
        this.auditLog.push({
            timestamp: Date.now(),
            type: 'approval_timeout',
            recordId: request.recordId,
            requestId,
            message: 'Approval request timed out',
            requestedBy: 'system',
        });
        // Cancel execution
        this.orchestrator.cancelExecution(request.recordId);
        this.stateEngine.transitionState(request.recordId, 'cancelled', {
            reason: 'approval_timeout',
            approvalRequestId: requestId,
        });
    }
    /**
     * Get pending approval requests
     */
    getPendingApprovals() {
        return Array.from(this.approvalRequests.values())
            .filter(req => !req.decidedAt);
    }
    /**
     * Get approval request
     */
    getApprovalRequest(requestId) {
        return this.approvalRequests.get(requestId);
    }
    /**
     * Get all approval requests
     */
    getAllApprovalRequests() {
        return Array.from(this.approvalRequests.values());
    }
    /**
     * Get approval requests for an execution
     */
    getApprovalRequestsByExecution(recordId) {
        return Array.from(this.approvalRequests.values())
            .filter(req => req.recordId === recordId);
    }
    /**
     * Get audit log
     */
    getAuditLog(filters) {
        let results = [...this.auditLog];
        if (filters?.recordId) {
            results = results.filter(e => e.recordId === filters.recordId);
        }
        if (filters?.requestId) {
            results = results.filter(e => e.requestId === filters.requestId);
        }
        if (filters?.type) {
            results = results.filter(e => e.type === filters.type);
        }
        if (filters?.startTime) {
            results = results.filter(e => e.timestamp >= filters.startTime);
        }
        if (filters?.endTime) {
            results = results.filter(e => e.timestamp <= filters.endTime);
        }
        return results;
    }
    /**
     * Export approval workflow evidence
     */
    exportApprovalEvidence(recordId) {
        const record = this.runtime.getExecutionRecord(recordId);
        if (!record) {
            throw new Error(`Record '${recordId}' not found`);
        }
        const approvalRequests = this.getApprovalRequestsByExecution(recordId);
        const auditEntries = this.getAuditLog({ recordId });
        return {
            recordId,
            executionStatus: record.status,
            startTime: record.startTime,
            endTime: record.endTime,
            approvalRequests,
            auditLog: auditEntries,
            summary: {
                totalApprovalRequests: approvalRequests.length,
                approvedRequests: approvalRequests.filter(r => r.approved).length,
                rejectedRequests: approvalRequests.filter(r => r.approved === false).length,
                pendingRequests: approvalRequests.filter(r => !r.decidedAt).length,
                averageDecisionTime: this.calculateAverageDecisionTime(approvalRequests),
            },
        };
    }
    /**
     * Calculate average time to decision
     */
    calculateAverageDecisionTime(approvals) {
        const decisionsWithTime = approvals
            .filter(r => r.decidedAt)
            .map(r => r.decidedAt - r.createdAt);
        if (decisionsWithTime.length === 0)
            return 0;
        return decisionsWithTime.reduce((a, b) => a + b, 0) / decisionsWithTime.length;
    }
    /**
     * Cleanup
     */
    async cleanup() {
        // Clear all timeouts
        for (const timeout of this.approvalTimeouts.values()) {
            clearTimeout(timeout);
        }
        this.approvalTimeouts.clear();
        console.log('[HumanApprovalRuntime] Cleaned up');
    }
}
//# sourceMappingURL=approval-runtime.js.map