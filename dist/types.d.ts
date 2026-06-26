export type ExecutionStatus = 'pending' | 'running' | 'completed' | 'failed' | 'paused' | 'cancelled' | 'waiting_approval';
export type StateTransition = 'start' | 'pause' | 'resume' | 'complete' | 'fail' | 'retry' | 'cancel' | 'request_approval' | 'approve' | 'reject';
export interface ExecutionResult {
    success: boolean;
    output: any;
    error?: Error;
    duration: number;
    timestamp: number;
}
export interface Agent {
    id: string;
    name: string;
    handler: (input: any) => Promise<ExecutionResult>;
    timeout?: number;
    retryPolicy?: RetryPolicy;
}
export interface RetryPolicy {
    maxAttempts: number;
    backoffMs: number;
    backoffMultiplier: number;
}
export interface Task {
    id: string;
    name: string;
    definition: TaskDefinition;
    createdAt: number;
}
export interface TaskDefinition {
    type: 'sequential' | 'parallel' | 'conditional' | 'fan_out' | 'fan_in';
    steps: Step[];
    timeout?: number;
    retryPolicy?: RetryPolicy;
}
export interface Step {
    id: string;
    agentId: string;
    input?: any;
    condition?: (output: any) => boolean;
    retryRouting?: Step[];
    fallbackRouting?: Step[];
}
export interface ExecutionRecord {
    id: string;
    taskId: string;
    status: ExecutionStatus;
    startTime: number;
    endTime?: number;
    steps: StepExecution[];
    events: ExecutionEvent[];
    approvalRequests?: ApprovalRequest[];
}
export interface StepExecution {
    stepId: string;
    agentId: string;
    status: ExecutionStatus;
    attempts: number;
    results: ExecutionResult[];
    error?: Error;
}
export interface ExecutionEvent {
    timestamp: number;
    type: StateTransition;
    recordId: string;
    data: any;
}
export interface ApprovalRequest {
    id: string;
    taskId: string;
    recordId: string;
    stepId: string;
    message: string;
    createdAt: number;
    decidedAt?: number;
    decidedBy?: string;
    approved?: boolean;
    rejectionReason?: string;
}
export interface RuntimeConfig {
    maxConcurrentExecutions: number;
    defaultTimeout: number;
    stateStoragePath: string;
    logStoragePath: string;
    enableReplay: boolean;
}
export interface WorkerState {
    id: string;
    status: 'idle' | 'working' | 'paused' | 'stopped';
    currentTaskId?: string;
    currentRecordId?: string;
    assignedAt?: number;
}
//# sourceMappingURL=types.d.ts.map