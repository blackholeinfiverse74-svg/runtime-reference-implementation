import { Agent, Task, ExecutionRecord, ExecutionStatus, RuntimeConfig } from './types.js';
import { WorkerPool } from './worker.js';
/**
 * Runtime - Main execution runtime bootstrap and orchestration
 */
export declare class Runtime {
    private agentRegistry;
    private taskRegistry;
    private executionStore;
    private eventLog;
    private configManager;
    private workerPool;
    private initialized;
    constructor(config?: Partial<RuntimeConfig>);
    /**
     * Register an agent with the runtime
     */
    registerAgent(agent: Agent): void;
    /**
     * Register a task definition with the runtime
     */
    registerTask(task: Task): void;
    /**
     * Get an agent by ID
     */
    getAgent(agentId: string): Agent;
    /**
     * Get a task by ID
     */
    getTask(taskId: string): Task;
    /**
     * Check if an agent exists
     */
    hasAgent(agentId: string): boolean;
    /**
     * Check if a task exists
     */
    hasTask(taskId: string): boolean;
    /**
     * Get all registered agents
     */
    getAgents(): Agent[];
    /**
     * Get all registered tasks
     */
    getTasks(): Task[];
    /**
     * Create a new execution record for a task
     */
    createExecutionRecord(taskId: string): ExecutionRecord;
    /**
     * Get an execution record
     */
    getExecutionRecord(recordId: string): ExecutionRecord | undefined;
    /**
     * Update execution record status
     */
    updateExecutionStatus(recordId: string, status: ExecutionStatus, data?: any): void;
    /**
     * Get all execution records
     */
    getExecutionRecords(): ExecutionRecord[];
    /**
     * Get execution records for a specific task
     */
    getExecutionRecordsByTask(taskId: string): ExecutionRecord[];
    /**
     * Get event log for an execution
     */
    getExecutionEvents(recordId: string): {
        timestamp: number;
        type: string;
        recordId: string;
        data: any;
    }[];
    /**
     * Get all events
     */
    getAllEvents(): {
        timestamp: number;
        type: string;
        recordId: string;
        data: any;
    }[];
    /**
     * Get worker pool
     */
    getWorkerPool(): WorkerPool;
    /**
     * Get runtime configuration
     */
    getConfig(): RuntimeConfig;
    /**
     * Get runtime status
     */
    getStatus(): {
        initialized: boolean;
        agents: number;
        tasks: number;
        executions: number;
        workers: {
            total: number;
            idle: number;
            working: number;
        };
    };
    /**
     * Shutdown the runtime gracefully
     */
    shutdown(): Promise<void>;
}
export declare function initializeRuntime(config?: Partial<RuntimeConfig>): Runtime;
export declare function getRuntime(): Runtime;
//# sourceMappingURL=runtime.d.ts.map