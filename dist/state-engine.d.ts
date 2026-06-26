import { ExecutionStatus } from './types.js';
import { Runtime } from './runtime.js';
/**
 * StateEngine - manages state transitions and validation
 */
export declare class StateEngine {
    private runtime;
    private eventLog;
    private stateHistory;
    constructor(runtime: Runtime);
    /**
     * Transition state for an execution
     */
    transitionState(recordId: string, targetStatus: ExecutionStatus, data?: any): boolean;
    /**
     * Check if a transition is valid
     */
    isValidTransition(from: ExecutionStatus, to: ExecutionStatus): boolean;
    /**
     * Get state history for an execution
     */
    getStateHistory(recordId: string): ExecutionStatus[];
    /**
     * Get complete execution lifecycle
     */
    getExecutionLifecycle(recordId: string): {
        recordId: string;
        initialStatus: ExecutionStatus;
        currentStatus: ExecutionStatus;
        stateHistory: ExecutionStatus[];
        events: any[];
        duration: number;
    };
    /**
     * Validate complete lifecycle progression
     */
    validateLifecycleProgression(recordId: string): {
        valid: boolean;
        issues: string[];
    };
    /**
     * Check if execution reached terminal state
     */
    isTerminal(recordId: string): boolean;
    /**
     * Log state change event
     */
    private logStateChange;
    /**
     * Get transition rules
     */
    getTransitionRules(): Record<ExecutionStatus, ExecutionStatus[]>;
    /**
     * Is state recoverable?
     */
    isRecoverable(recordId: string): boolean;
    /**
     * Get recovery recommendations
     */
    getRecoveryRecommendations(recordId: string): string[];
}
//# sourceMappingURL=state-engine.d.ts.map