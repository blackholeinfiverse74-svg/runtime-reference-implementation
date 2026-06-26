import { Agent, Task, ExecutionRecord, ApprovalRequest, RuntimeConfig } from './types.js';

/**
 * Agent Registry - manages agent registration and lookup
 */
export class AgentRegistry {
  private agents: Map<string, Agent> = new Map();

  register(agent: Agent): void {
    if (this.agents.has(agent.id)) {
      throw new Error(`Agent with id '${agent.id}' already registered`);
    }
    this.agents.set(agent.id, agent);
    console.log(`[AgentRegistry] Registered agent: ${agent.name} (${agent.id})`);
  }

  get(agentId: string): Agent {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent '${agentId}' not found`);
    }
    return agent;
  }

  getAll(): Agent[] {
    return Array.from(this.agents.values());
  }

  exists(agentId: string): boolean {
    return this.agents.has(agentId);
  }
}

/**
 * Task Registry - manages task definitions and lookup
 */
export class TaskRegistry {
  private tasks: Map<string, Task> = new Map();

  register(task: Task): void {
    if (this.tasks.has(task.id)) {
      throw new Error(`Task with id '${task.id}' already registered`);
    }
    this.tasks.set(task.id, task);
    console.log(`[TaskRegistry] Registered task: ${task.name} (${task.id})`);
  }

  get(taskId: string): Task {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error(`Task '${taskId}' not found`);
    }
    return task;
  }

  getAll(): Task[] {
    return Array.from(this.tasks.values());
  }

  exists(taskId: string): boolean {
    return this.tasks.has(taskId);
  }
}

/**
 * Execution Store - manages execution records and state
 */
export class ExecutionStore {
  private records: Map<string, ExecutionRecord> = new Map();
  private approvalRequests: Map<string, ApprovalRequest> = new Map();

  saveRecord(record: ExecutionRecord): void {
    this.records.set(record.id, { ...record });
  }

  getRecord(recordId: string): ExecutionRecord | undefined {
    const record = this.records.get(recordId);
    return record ? { ...record } : undefined;
  }

  getAllRecords(): ExecutionRecord[] {
    return Array.from(this.records.values());
  }

  updateRecord(recordId: string, updates: Partial<ExecutionRecord>): void {
    const record = this.records.get(recordId);
    if (!record) {
      throw new Error(`Record '${recordId}' not found`);
    }
    this.records.set(recordId, { ...record, ...updates });
  }

  saveApprovalRequest(request: ApprovalRequest): void {
    this.approvalRequests.set(request.id, { ...request });
  }

  getApprovalRequest(requestId: string): ApprovalRequest | undefined {
    const req = this.approvalRequests.get(requestId);
    return req ? { ...req } : undefined;
  }

  getPendingApprovalRequests(): ApprovalRequest[] {
    return Array.from(this.approvalRequests.values())
      .filter(req => req.decidedAt === undefined);
  }

  updateApprovalRequest(requestId: string, updates: Partial<ApprovalRequest>): void {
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
  private events: Array<{
    timestamp: number;
    type: string;
    recordId: string;
    data: any;
  }> = [];

  log(type: string, recordId: string, data: any = {}): void {
    this.events.push({
      timestamp: Date.now(),
      type,
      recordId,
      data,
    });
  }

  getEvents(recordId: string): typeof this.events {
    return this.events.filter(e => e.recordId === recordId);
  }

  getAllEvents(): typeof this.events {
    return [...this.events];
  }
}

/**
 * ConfigurationManager - loads and manages runtime configuration
 */
export class ConfigurationManager {
  private config: RuntimeConfig;

  constructor(config?: Partial<RuntimeConfig>) {
    this.config = {
      maxConcurrentExecutions: config?.maxConcurrentExecutions ?? 10,
      defaultTimeout: config?.defaultTimeout ?? 30000,
      stateStoragePath: config?.stateStoragePath ?? './state',
      logStoragePath: config?.logStoragePath ?? './logs',
      enableReplay: config?.enableReplay ?? true,
    };
  }

  getConfig(): RuntimeConfig {
    return { ...this.config };
  }

  update(updates: Partial<RuntimeConfig>): void {
    this.config = { ...this.config, ...updates };
  }
}
