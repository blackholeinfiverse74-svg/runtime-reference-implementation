import { ExecutionRecord } from './types.js';
import { Runtime } from './runtime.js';
interface QueuedExecution {
    recordId: string;
    taskId: string;
    addedAt: number;
    priority: number;
}
/**
 * TaskQueue - manages pending executions
 */
export declare class TaskQueue {
    private queue;
    enqueue(execution: QueuedExecution): void;
    dequeue(): QueuedExecution | null;
    peek(): QueuedExecution | null;
    size(): number;
    isEmpty(): boolean;
    remove(recordId: string): boolean;
    getAll(): QueuedExecution[];
    clear(): void;
}
/**
 * Orchestrator - manages task assignment and execution scheduling
 */
export declare class Orchestrator {
    private runtime;
    private queue;
    private workerPool;
    private activeExecutions;
    private running;
    private schedulerInterval;
    constructor(runtime: Runtime);
    /**
     * Start the orchestrator scheduler
     */
    start(): Promise<void>;
    /**
     * Stop the orchestrator
     */
    stop(): Promise<void>;
    /**
     * Enqueue a task for execution
     */
    enqueue(taskId: string, priority?: number): ExecutionRecord;
    /**
     * Cancel an execution
     */
    cancelExecution(recordId: string): boolean;
    /**
     * Pause an execution
     */
    pauseExecution(recordId: string): boolean;
    /**
     * Resume an execution
     */
    resumeExecution(recordId: string): boolean;
    /**
     * Get queue status
     */
    getQueueStatus(): {
        queueSize: number;
        activeExecutions: number;
        queuedItems: QueuedExecution[];
        activeItems: {
            recordId: string;
            taskId: string;
            workerId: string;
            cancellationRequested: boolean;
        }[];
    };
    /**
     * Schedule next execution from queue
     */
    private scheduleNext;
    /**
     * Execute a task on a specific worker
     */
    private executeOnWorker;
    /**
     * Execute a complete task
     */
    private executeTask;
    /**
     * Execute task definition (placeholder for now)
     */
    private executeTaskDefinition;
    /**
     * Is orchestrator running?
     */
    isRunning(): boolean;
}
export {};
//# sourceMappingURL=orchestrator.d.ts.map