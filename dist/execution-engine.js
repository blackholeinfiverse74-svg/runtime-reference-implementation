import { createTimeout, retryWithBackoff } from './utils.js';
/**
 * Execution Engine - handles task execution with support for multiple patterns
 */
export class ExecutionEngine {
    constructor(runtime) {
        this.activeExecutions = new Map();
        this.runtime = runtime;
        console.log('[ExecutionEngine] Initialized');
    }
    /**
     * Execute a task
     */
    async executeTask(taskId, recordId) {
        const task = this.runtime.getTask(taskId);
        const record = this.runtime.getExecutionRecord(recordId);
        if (!record) {
            throw new Error(`Record '${recordId}' not found`);
        }
        const context = {
            recordId,
            taskId,
            task,
            record,
            stepResults: new Map(),
            startTime: Date.now(),
        };
        this.activeExecutions.set(recordId, context);
        try {
            console.log(`[ExecutionEngine] Starting execution of task ${taskId} (${recordId})`);
            const result = await this.executeDefinition(task.definition, context);
            context.record.status = 'completed';
            context.record.endTime = Date.now();
            console.log(`[ExecutionEngine] Task execution completed (${recordId})`);
            return result;
        }
        catch (error) {
            context.record.status = 'failed';
            context.record.endTime = Date.now();
            console.error(`[ExecutionEngine] Task execution failed: ${error instanceof Error ? error.message : String(error)}`);
            return {
                success: false,
                output: null,
                error: error instanceof Error ? error : new Error(String(error)),
                duration: Date.now() - context.startTime,
                timestamp: Date.now(),
            };
        }
        finally {
            this.activeExecutions.delete(recordId);
        }
    }
    /**
     * Execute task definition based on type
     */
    async executeDefinition(definition, context) {
        console.log(`[ExecutionEngine] Executing ${definition.type} task definition`);
        switch (definition.type) {
            case 'sequential':
                return this.executeSequential(definition, context);
            case 'parallel':
                return this.executeParallel(definition, context);
            case 'conditional':
                return this.executeConditional(definition, context);
            case 'fan_out':
                return this.executeFanOut(definition, context);
            case 'fan_in':
                return this.executeFanIn(definition, context);
            default:
                throw new Error(`Unknown task type: ${definition.type}`);
        }
    }
    /**
     * Sequential execution - execute steps one after another
     */
    async executeSequential(definition, context) {
        console.log(`[ExecutionEngine] Executing ${definition.steps.length} steps sequentially`);
        const startTime = Date.now();
        let lastResult = null;
        for (let i = 0; i < definition.steps.length; i++) {
            const step = definition.steps[i];
            console.log(`[ExecutionEngine] Sequential step ${i + 1}/${definition.steps.length}: ${step.id}`);
            try {
                lastResult = await this.executeStep(step, context, lastResult);
                context.stepResults.set(step.id, lastResult);
                if (!lastResult.success) {
                    console.log(`[ExecutionEngine] Step ${step.id} failed, executing fallback routing if available`);
                    if (step.fallbackRouting && step.fallbackRouting.length > 0) {
                        for (const fallbackStep of step.fallbackRouting) {
                            console.log(`[ExecutionEngine] Executing fallback step: ${fallbackStep.id}`);
                            lastResult = await this.executeStep(fallbackStep, context, lastResult);
                            context.stepResults.set(fallbackStep.id, lastResult);
                            if (lastResult.success)
                                break;
                        }
                    }
                    if (!lastResult.success) {
                        throw new Error(`Step ${step.id} failed and no fallback recovered`);
                    }
                }
            }
            catch (error) {
                console.error(`[ExecutionEngine] Error executing step ${step.id}:`, error);
                throw error;
            }
        }
        return {
            success: true,
            output: lastResult?.output,
            duration: Date.now() - startTime,
            timestamp: Date.now(),
        };
    }
    /**
     * Parallel execution - execute steps concurrently
     */
    async executeParallel(definition, context) {
        console.log(`[ExecutionEngine] Executing ${definition.steps.length} steps in parallel`);
        const startTime = Date.now();
        const promises = definition.steps.map(step => this.executeStep(step, context, null).then(result => {
            context.stepResults.set(step.id, result);
            return result;
        }).catch(error => {
            console.error(`[ExecutionEngine] Parallel step ${step.id} failed:`, error);
            return {
                success: false,
                output: null,
                error,
                duration: 0,
                timestamp: Date.now(),
            };
        }));
        const results = await Promise.all(promises);
        const allSuccessful = results.every(r => r.success);
        if (!allSuccessful) {
            throw new Error('One or more parallel steps failed');
        }
        return {
            success: true,
            output: results.map(r => r.output),
            duration: Date.now() - startTime,
            timestamp: Date.now(),
        };
    }
    /**
     * Conditional execution - execute steps based on conditions
     */
    async executeConditional(definition, context) {
        console.log(`[ExecutionEngine] Executing ${definition.steps.length} conditional steps`);
        const startTime = Date.now();
        let lastResult = null;
        for (const step of definition.steps) {
            // Check condition
            if (step.condition) {
                const shouldExecute = step.condition(lastResult?.output);
                console.log(`[ExecutionEngine] Step ${step.id} condition evaluated to: ${shouldExecute}`);
                if (!shouldExecute) {
                    console.log(`[ExecutionEngine] Skipping step ${step.id} due to condition`);
                    continue;
                }
            }
            lastResult = await this.executeStep(step, context, lastResult);
            context.stepResults.set(step.id, lastResult);
            if (!lastResult.success) {
                throw new Error(`Conditional step ${step.id} failed`);
            }
        }
        return {
            success: true,
            output: lastResult?.output,
            duration: Date.now() - startTime,
            timestamp: Date.now(),
        };
    }
    /**
     * Fan-out execution - fan out to multiple parallel steps then return
     */
    async executeFanOut(definition, context) {
        console.log(`[ExecutionEngine] Executing fan-out with ${definition.steps.length} branches`);
        return this.executeParallel(definition, context);
    }
    /**
     * Fan-in execution - wait for multiple inputs and aggregate
     */
    async executeFanIn(definition, context) {
        console.log(`[ExecutionEngine] Executing fan-in with ${definition.steps.length} steps`);
        const startTime = Date.now();
        const results = await Promise.all(definition.steps.map(step => this.executeStep(step, context, null)));
        // Aggregate results
        const output = results.map(r => r.output);
        return {
            success: results.every(r => r.success),
            output,
            duration: Date.now() - startTime,
            timestamp: Date.now(),
        };
    }
    /**
     * Execute a single step
     */
    async executeStep(step, context, previousResult) {
        console.log(`[ExecutionEngine] Executing step: ${step.id} (agent: ${step.agentId})`);
        const agent = this.runtime.getAgent(step.agentId);
        const timeout = agent.timeout || this.runtime.getConfig().defaultTimeout;
        const retryPolicy = agent.retryPolicy || step.id.includes('retry') ? { maxAttempts: 3, backoffMs: 100, backoffMultiplier: 2 } : undefined;
        try {
            const input = step.input || previousResult?.output;
            let result;
            if (retryPolicy) {
                console.log(`[ExecutionEngine] Executing step with retry policy (${retryPolicy.maxAttempts} attempts)`);
                result = await retryWithBackoff(async () => {
                    return await Promise.race([
                        agent.handler(input),
                        createTimeout(timeout, `Step execution timeout after ${timeout}ms`)
                    ]);
                }, retryPolicy.maxAttempts, retryPolicy.backoffMs, retryPolicy.backoffMultiplier);
            }
            else {
                result = await Promise.race([
                    agent.handler(input),
                    createTimeout(timeout, `Step execution timeout after ${timeout}ms`)
                ]);
            }
            console.log(`[ExecutionEngine] Step ${step.id} completed: ${result.success ? 'success' : 'failed'}`);
            return result;
        }
        catch (error) {
            console.error(`[ExecutionEngine] Step ${step.id} error:`, error);
            // Check for retry routing
            if (step.retryRouting && step.retryRouting.length > 0) {
                console.log(`[ExecutionEngine] Executing retry routing for step ${step.id}`);
                for (const retryStep of step.retryRouting) {
                    console.log(`[ExecutionEngine] Attempting retry step: ${retryStep.id}`);
                    try {
                        const retryResult = await this.executeStep(retryStep, context, previousResult);
                        if (retryResult.success) {
                            return retryResult;
                        }
                    }
                    catch (retryError) {
                        console.error(`[ExecutionEngine] Retry step ${retryStep.id} also failed:`, retryError);
                    }
                }
            }
            return {
                success: false,
                output: null,
                error: error instanceof Error ? error : new Error(String(error)),
                duration: 0,
                timestamp: Date.now(),
            };
        }
    }
    /**
     * Cancel an execution
     */
    cancelExecution(recordId) {
        const execution = this.activeExecutions.get(recordId);
        if (execution) {
            execution.cancelled = true;
            console.log(`[ExecutionEngine] Execution ${recordId} marked for cancellation`);
            return true;
        }
        return false;
    }
    /**
     * Get active executions
     */
    getActiveExecutions() {
        return Array.from(this.activeExecutions.keys());
    }
}
//# sourceMappingURL=execution-engine.js.map