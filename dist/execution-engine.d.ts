import { ExecutionResult } from './types.js';
import { Runtime } from './runtime.js';
/**
 * Execution Engine - handles task execution with support for multiple patterns
 */
export declare class ExecutionEngine {
    private runtime;
    private activeExecutions;
    constructor(runtime: Runtime);
    /**
     * Execute a task
     */
    executeTask(taskId: string, recordId: string): Promise<ExecutionResult>;
    /**
     * Execute task definition based on type
     */
    private executeDefinition;
    /**
     * Sequential execution - execute steps one after another
     */
    private executeSequential;
    /**
     * Parallel execution - execute steps concurrently
     */
    private executeParallel;
    /**
     * Conditional execution - execute steps based on conditions
     */
    private executeConditional;
    /**
     * Fan-out execution - fan out to multiple parallel steps then return
     */
    private executeFanOut;
    /**
     * Fan-in execution - wait for multiple inputs and aggregate
     */
    private executeFanIn;
    /**
     * Execute a single step
     */
    private executeStep;
    /**
     * Cancel an execution
     */
    cancelExecution(recordId: string): boolean;
    /**
     * Get active executions
     */
    getActiveExecutions(): string[];
}
//# sourceMappingURL=execution-engine.d.ts.map