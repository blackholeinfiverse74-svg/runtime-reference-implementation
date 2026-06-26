import {
  ExecutionRecord,
  ExecutionEvent,
  Task,
  Step
} from './types.js';
import { Runtime } from './runtime.js';
import { StateEngine } from './state-engine.js';
import { generateRecordId } from './utils.js';

/**
 * ReplayPrototype - enables replaying of previous executions
 */
export class ReplayPrototype {
  private runtime: Runtime;
  private stateEngine: StateEngine;

  constructor(runtime: Runtime, stateEngine: StateEngine) {
    this.runtime = runtime;
    this.stateEngine = stateEngine;
    console.log('[ReplayPrototype] Initialized');
  }

  /**
   * Create a replay of a completed execution
   */
  async replayExecution(originalRecordId: string, taskId?: string): Promise<ExecutionRecord> {
    const originalRecord = this.runtime.getExecutionRecord(originalRecordId);
    if (!originalRecord) {
      throw new Error(`Original record '${originalRecordId}' not found`);
    }

    const targetTaskId = taskId || originalRecord.taskId;
    if (!this.runtime.hasTask(targetTaskId)) {
      throw new Error(`Task '${targetTaskId}' not found`);
    }

    console.log(`[ReplayPrototype] Replaying execution: ${originalRecordId} as new execution`);

    // Create new record
    const newRecordId = generateRecordId();
    const newRecord: ExecutionRecord = {
      id: newRecordId,
      taskId: targetTaskId,
      status: 'pending',
      startTime: Date.now(),
      steps: [...originalRecord.steps],
      events: [],
    };

    // Save new record
    this.runtime.getExecutionRecord(originalRecordId); // Ensure original exists

    // Copy over step executions
    const replayStartTime = Date.now();
    console.log(`[ReplayPrototype] Starting replay execution: ${newRecordId}`);

    this.stateEngine.transitionState(newRecordId, 'running', {
      replayOf: originalRecordId,
      replayStartTime,
    });

    return newRecord;
  }

  /**
   * Replay from a specific step onwards (partial replay)
   */
  async replayFromStep(
    originalRecordId: string,
    stepId: string,
    taskId?: string
  ): Promise<ExecutionRecord> {
    const originalRecord = this.runtime.getExecutionRecord(originalRecordId);
    if (!originalRecord) {
      throw new Error(`Original record '${originalRecordId}' not found`);
    }

    const targetTaskId = taskId || originalRecord.taskId;
    if (!this.runtime.hasTask(targetTaskId)) {
      throw new Error(`Task '${targetTaskId}' not found`);
    }

    // Find step index
    const stepIndex = originalRecord.steps.findIndex(s => s.stepId === stepId);
    if (stepIndex === -1) {
      throw new Error(`Step '${stepId}' not found in original execution`);
    }

    console.log(`[ReplayPrototype] Partial replay from step ${stepId} (index ${stepIndex})`);

    // Create new record with steps from stepIndex onwards
    const newRecordId = generateRecordId();
    const newRecord: ExecutionRecord = {
      id: newRecordId,
      taskId: targetTaskId,
      status: 'pending',
      startTime: Date.now(),
      steps: originalRecord.steps.slice(stepIndex),
      events: [],
    };

    this.stateEngine.transitionState(newRecordId, 'running', {
      replayOf: originalRecordId,
      replayFromStep: stepId,
      replayFromIndex: stepIndex,
    });

    console.log(
      `[ReplayPrototype] Partial replay created: ${newRecordId} ` +
      `(${originalRecord.steps.length - stepIndex} steps)`
    );

    return newRecord;
  }

  /**
   * Compare two executions
   */
  compareExecutions(recordId1: string, recordId2: string): ExecutionComparison {
    const record1 = this.runtime.getExecutionRecord(recordId1);
    const record2 = this.runtime.getExecutionRecord(recordId2);

    if (!record1 || !record2) {
      throw new Error('One or both records not found');
    }

    console.log(`[ReplayPrototype] Comparing executions: ${recordId1} vs ${recordId2}`);

    const comparison: ExecutionComparison = {
      record1: {
        id: record1.id,
        taskId: record1.taskId,
        status: record1.status,
        startTime: record1.startTime,
        endTime: record1.endTime,
        duration: record1.endTime ? record1.endTime - record1.startTime : 0,
        stepCount: record1.steps.length,
      },
      record2: {
        id: record2.id,
        taskId: record2.taskId,
        status: record2.status,
        startTime: record2.startTime,
        endTime: record2.endTime,
        duration: record2.endTime ? record2.endTime - record2.startTime : 0,
        stepCount: record2.steps.length,
      },
      differences: {
        taskMatch: record1.taskId === record2.taskId,
        statusMatch: record1.status === record2.status,
        stepCountMatch: record1.steps.length === record2.steps.length,
        durationDifference: record1.endTime && record2.endTime
          ? Math.abs((record1.endTime - record1.startTime) - (record2.endTime - record2.startTime))
          : null,
      },
      verdict: 'similar', // Will be updated below
    };

    // Determine verdict
    const allMatch =
      comparison.differences.taskMatch &&
      comparison.differences.statusMatch &&
      comparison.differences.stepCountMatch;

    if (allMatch) {
      comparison.verdict = 'identical';
    } else if (
      record1.status === record2.status &&
      record1.taskId === record2.taskId
    ) {
      comparison.verdict = 'similar';
    } else {
      comparison.verdict = 'different';
    }

    return comparison;
  }

  /**
   * Export execution state for replay
   */
  exportExecutionState(recordId: string): ExecutionReplayPackage {
    const record = this.runtime.getExecutionRecord(recordId);
    if (!record) {
      throw new Error(`Record '${recordId}' not found`);
    }

    const task = this.runtime.getTask(record.taskId);
    const events = this.runtime.getExecutionEvents(recordId);
    const lifecycle = this.stateEngine.getExecutionLifecycle(recordId);

    console.log(`[ReplayPrototype] Exporting execution state: ${recordId}`);

    return {
      metadata: {
        originalRecordId: recordId,
        exportedAt: Date.now(),
        runtimeVersion: '0.1.0',
      },
      execution: {
        record,
        task: {
          id: task.id,
          name: task.name,
          definition: task.definition,
        },
        events,
        lifecycle,
      },
    };
  }

  /**
   * Import and reconstruct from replay package
   */
  async reconstructFromPackage(
    pkg: ExecutionReplayPackage,
    newTaskId?: string
  ): Promise<ExecutionRecord> {
    const targetTaskId = newTaskId || pkg.execution.task.id;

    if (!this.runtime.hasTask(targetTaskId)) {
      throw new Error(`Task '${targetTaskId}' not found for reconstruction`);
    }

    console.log(
      `[ReplayPrototype] Reconstructing from package: ${pkg.metadata.originalRecordId}`
    );

    // Create new record based on original
    const newRecordId = generateRecordId();
    const originalRecord = pkg.execution.record;

    const newRecord: ExecutionRecord = {
      id: newRecordId,
      taskId: targetTaskId,
      status: 'pending',
      startTime: Date.now(),
      steps: [...originalRecord.steps],
      events: [],
    };

    // Update state to mark as reconstruction
    this.stateEngine.transitionState(newRecordId, 'running', {
      reconstructedFrom: pkg.metadata.originalRecordId,
      reconstructedAt: Date.now(),
    });

    console.log(
      `[ReplayPrototype] Reconstruction complete: ${newRecordId} ` +
      `(from ${pkg.metadata.originalRecordId})`
    );

    return newRecord;
  }

  /**
   * Validate replay feasibility
   */
  validateReplayFeasibility(recordId: string): ReplayFeasibility {
    const record = this.runtime.getExecutionRecord(recordId);
    if (!record) {
      throw new Error(`Record '${recordId}' not found`);
    }

    const issues: string[] = [];
    const warnings: string[] = [];

    // Check record is complete
    if (!record.endTime) {
      issues.push('Record not in terminal state, replay may not be complete');
    }

    // Check steps exist
    if (record.steps.length === 0) {
      warnings.push('No step execution data recorded');
    }

    // Check task still exists
    if (!this.runtime.hasTask(record.taskId)) {
      issues.push(`Original task '${record.taskId}' no longer registered`);
    }

    // Check agents exist
    const task = this.runtime.getTask(record.taskId);
    for (const step of task.definition.steps) {
      if (!this.runtime.hasAgent(step.agentId)) {
        issues.push(`Agent '${step.agentId}' for step '${step.id}' not registered`);
      }
    }

    return {
      recordId,
      feasible: issues.length === 0,
      issues,
      warnings,
      canReplay: issues.length === 0,
      canPartialReplay: issues.length <= 1, // Even with some missing agents, partial replay might work
    };
  }

  /**
   * Get replay history for an execution
   */
  getReplayHistory(originalRecordId: string): ReplayHistoryEntry[] {
    const allRecords = this.runtime.getExecutionRecords();
    const history: ReplayHistoryEntry[] = [];

    for (const record of allRecords) {
      const events = this.runtime.getExecutionEvents(record.id);
      for (const event of events) {
        if (event.data?.replayOf === originalRecordId) {
          history.push({
            timestamp: event.timestamp,
            originalRecordId,
            replayRecordId: record.id,
            replayType: event.data?.replayFromStep ? 'partial' : 'full',
          });
        }
      }
    }

    return history.sort((a, b) => a.timestamp - b.timestamp);
  }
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
