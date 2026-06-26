/**
 * Agent Registry - manages agent registration and lookup
 */
export class AgentRegistry {
    constructor() {
        this.agents = new Map();
    }
    register(agent) {
        if (this.agents.has(agent.id)) {
            throw new Error(`Agent with id '${agent.id}' already registered`);
        }
        this.agents.set(agent.id, agent);
        console.log(`[AgentRegistry] Registered agent: ${agent.name} (${agent.id})`);
    }
    get(agentId) {
        const agent = this.agents.get(agentId);
        if (!agent) {
            throw new Error(`Agent '${agentId}' not found`);
        }
        return agent;
    }
    getAll() {
        return Array.from(this.agents.values());
    }
    exists(agentId) {
        return this.agents.has(agentId);
    }
}
/**
 * Task Registry - manages task definitions and lookup
 */
export class TaskRegistry {
    constructor() {
        this.tasks = new Map();
    }
    register(task) {
        if (this.tasks.has(task.id)) {
            throw new Error(`Task with id '${task.id}' already registered`);
        }
        this.tasks.set(task.id, task);
        console.log(`[TaskRegistry] Registered task: ${task.name} (${task.id})`);
    }
    get(taskId) {
        const task = this.tasks.get(taskId);
        if (!task) {
            throw new Error(`Task '${taskId}' not found`);
        }
        return task;
    }
    getAll() {
        return Array.from(this.tasks.values());
    }
    exists(taskId) {
        return this.tasks.has(taskId);
    }
}
/**
 * Execution Store - manages execution records and state
 */
export class ExecutionStore {
    constructor() {
        this.records = new Map();
        this.approvalRequests = new Map();
    }
    saveRecord(record) {
        this.records.set(record.id, { ...record });
    }
    getRecord(recordId) {
        const record = this.records.get(recordId);
        return record ? { ...record } : undefined;
    }
    getAllRecords() {
        return Array.from(this.records.values());
    }
    updateRecord(recordId, updates) {
        const record = this.records.get(recordId);
        if (!record) {
            throw new Error(`Record '${recordId}' not found`);
        }
        this.records.set(recordId, { ...record, ...updates });
    }
    saveApprovalRequest(request) {
        this.approvalRequests.set(request.id, { ...request });
    }
    getApprovalRequest(requestId) {
        const req = this.approvalRequests.get(requestId);
        return req ? { ...req } : undefined;
    }
    getPendingApprovalRequests() {
        return Array.from(this.approvalRequests.values())
            .filter(req => req.decidedAt === undefined);
    }
    updateApprovalRequest(requestId, updates) {
        const request = this.approvalRequests.get(requestId);
        if (!request) {
            throw new Error(`Approval request '${requestId}' not found`);
        }
        this.approvalRequests.set(requestId, { ...request, ...updates });
    }
}
/**
 * EventLog - manages execution events for audit trail
 */
export class EventLog {
    constructor() {
        this.events = [];
    }
    log(type, recordId, data = {}) {
        this.events.push({
            timestamp: Date.now(),
            type,
            recordId,
            data,
        });
    }
    getEvents(recordId) {
        return this.events.filter(e => e.recordId === recordId);
    }
    getAllEvents() {
        return [...this.events];
    }
}
/**
 * ConfigurationManager - loads and manages runtime configuration
 */
export class ConfigurationManager {
    constructor(config) {
        this.config = {
            maxConcurrentExecutions: config?.maxConcurrentExecutions ?? 10,
            defaultTimeout: config?.defaultTimeout ?? 30000,
            stateStoragePath: config?.stateStoragePath ?? './state',
            logStoragePath: config?.logStoragePath ?? './logs',
            enableReplay: config?.enableReplay ?? true,
        };
    }
    getConfig() {
        return { ...this.config };
    }
    update(updates) {
        this.config = { ...this.config, ...updates };
    }
}
//# sourceMappingURL=registries.js.map