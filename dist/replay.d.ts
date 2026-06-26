import { ExecutionRecord } from './types.js';
import { Runtime } from './runtime.js';
import { StateEngine } from './state-engine.js';
/**
 * ReplayPrototype - enables replaying of previous executions
 */
export declare class ReplayPrototype {
    private runtime;
    private stateEngine;
    constructor(runtime: Runtime, stateEngine: StateEngine);
    /**
     * Create a replay of a completed execution
     */
    replayExecution(originalRecordId: string, taskId?: string): Promise<ExecutionRecord>;
    /**
     * Replay from a specific step onwards (partial replay)
     */
    replayFromStep(originalRecordId: string, stepId: string, taskId?: string): Promise<ExecutionRecord>;
    /**
     * Compare two executions
     */
    compareExecutions(recordId1: string, recordId2: string): ExecutionComparison;
    /**
     * Export execution state for replay
     */
    exportExecutionState(recordId: string): ExecutionReplayPackage;
    /**
     * Import and reconstruct from replay package
     */
    reconstructFromPackage(pkg: ExecutionReplayPackage, newTaskId?: string): Promise<ExecutionRecord>;
    /**
     * Validate replay feasibility
     */
    validateReplayFeasibility(recordId: string): ReplayFeasibility;
    /**
     * Get replay history for an execution
     */
    getReplayHistory(originalRecordId: string): ReplayHistoryEntry[];
}
/**
 * ExecutionComparison - results of comparing two executions
 */
export interface ExecutionComparison {
    record1: {
        id: string;
        taskId: string;
        status: string;
        startTime: number;
        endTime?: number;
        duration: number;
        stepCount: number;
    };
    record2: {
        id: string;
        taskId: string;
        status: string;
        startTime: number;
        endTime?: number;
        duration: number;
        stepCount: number;
    };
    differences: {
        taskMatch: boolean;
        statusMatch: boolean;
        stepCountMatch: boolean;
        durationDifference: number | null;
    };
    verdict: 'identical' | 'similar' | 'different';
}
/**
 * ExecutionReplayPackage - portable replay data
 */
export interface ExecutionReplayPackage {
    metadata: {
        originalRecordId: string;
        exportedAt: number;
        runtimeVersion: string;
    };
    execution: {
        record: ExecutionRecord;
        task: {
            id: string;
            name: string;
            definition: any;
        };
        events: any[];
        lifecycle: any;
    };
}
/**
 * ReplayFeasibility - assessment of replay capability
 */
export interface ReplayFeasibility {
    recordId: string;
    feasible: boolean;
    issues: string[];
    warnings: string[];
    canReplay: boolean;
    canPartialReplay: boolean;
}
/**
 * ReplayHistoryEntry - record of a replay event
 */
export interface ReplayHistoryEntry {
    timestamp: number;
    originalRecordId: string;
    replayRecordId: string;
    replayType: 'full' | 'partial';
}
//# sourceMappingURL=replay.d.ts.map