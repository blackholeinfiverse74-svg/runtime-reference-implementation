import { Agent, Task, ExecutionRecord, ApprovalRequest, RuntimeConfig } from './types.js';
/**
 * Agent Registry - manages agent registration and lookup
 */
export declare class AgentRegistry {
    private agents;
    register(agent: Agent): void;
    get(agentId: string): Agent;
    getAll(): Agent[];
    exists(agentId: string): boolean;
}
/**
 * Task Registry - manages task definitions and lookup
 */
export declare class TaskRegistry {
    private tasks;
    register(task: Task): void;
    get(taskId: string): Task;
    getAll(): Task[];
    exists(taskId: string): boolean;
}
/**
 * Execution Store - manages execution records and state
 */
export declare class ExecutionStore {
    private records;
    private approvalRequests;
    saveRecord(record: ExecutionRecord): void;
    getRecord(recordId: string): ExecutionRecord | undefined;
    getAllRecords(): ExecutionRecord[];
    updateRecord(recordId: string, updates: Partial<ExecutionRecord>): void;
    saveApprovalRequest(request: ApprovalRequest): void;
    getApprovalRequest(requestId: string): ApprovalRequest | undefined;
    getPendingApprovalRequests(): ApprovalRequest[];
    updateApprovalRequest(requestId: string, updates: Partial<ApprovalRequest>): void;
}
/**
 * EventLog - manages execution events for audit trail
 */
export declare class EventLog {
    private events;
    log(type: string, recordId: string, data?: any): void;
    getEvents(recordId: string): typeof this.events;
    getAllEvents(): typeof this.events;
}
/**
 * ConfigurationManager - loads and manages runtime configuration
 */
export declare class ConfigurationManager {
    private config;
    constructor(config?: Partial<RuntimeConfig>);
    getConfig(): RuntimeConfig;
    update(updates: Partial<RuntimeConfig>): void;
}
//# sourceMappingURL=registries.d.ts.map