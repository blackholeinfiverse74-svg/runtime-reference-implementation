import { Runtime, Agent, Task } from './index.js';
import { Orchestrator } from './orchestrator.js';
import { ExecutionEngine } from './execution-engine.js';
import { StateEngine } from './state-engine.js';
import { HumanApprovalRuntime } from './approval-runtime.js';
import { ReplayPrototype } from './replay.js';
/**
 * Demo helper for running demonstrations
 */
export declare class DemoHelper {
    private runtime;
    private orchestrator;
    private executionEngine;
    private stateEngine;
    private approvalRuntime;
    private replayPrototype;
    constructor();
    getRuntimeInstance(): Runtime;
    getRuntime(): Runtime;
    getOrchestrator(): Orchestrator;
    getExecutionEngine(): ExecutionEngine;
    getStateEngine(): StateEngine;
    getApprovalRuntime(): HumanApprovalRuntime;
    getReplayPrototype(): ReplayPrototype;
    /**
     * Register demo agent
     */
    registerAgent(agent: Agent): void;
    /**
     * Register demo task
     */
    registerTask(task: Task): void;
    /**
     * Create a simple success agent
     */
    createSuccessAgent(agentId: string, name: string, delayMs?: number): Agent;
    /**
     * Create a failing agent
     */
    createFailingAgent(agentId: string, name: string, delayMs?: number): Agent;
    /**
     * Create a retry agent (fails first N times, then succeeds)
     */
    createRetryAgent(agentId: string, name: string, failCount?: number): Agent;
    /**
     * Create a data processing agent
     */
    createProcessingAgent(agentId: string, name: string, processName: string): Agent;
    /**
     * Format demo output
     */
    formatDemoOutput(title: string, content: string): string;
    /**
     * Print execution summary
     */
    printExecutionSummary(recordId: string): void;
    /**
     * Print runtime status
     */
    printRuntimeStatus(): void;
    /**
     * Cleanup demo
     */
    cleanup(): Promise<void>;
}
//# sourceMappingURL=demo-helper.d.ts.map