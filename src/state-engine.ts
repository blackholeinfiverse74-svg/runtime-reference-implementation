import {
  ExecutionStatus,
  StateTransition,
  ExecutionRecord,
  ExecutionEvent
} from './types.js';
import { Runtime } from './runtime.js';
import { EventLog } from './registries.js';

/**
 * State transitions diagram
 * 
 * pending -> running -> completed
 *        -> running -> failed -> (retry via orchestrator or manual)
 *        -> cancelled
 * running -> paused -> running -> completed
 *        -> running -> waiting_approval -> running/paused
 */

const VALID_TRANSITIONS: Record<ExecutionStatus, ExecutionStatus[]> = {
  'pending': ['running', 'cancelled'],
  'running': ['completed', 'failed', 'paused', 'waiting_approval', 'cancelled'],
  'completed': [],
  'failed': [],
  'paused': ['running', 'cancelled'],
  'cancelled': [],
  'waiting_approval': ['running', 'paused', 'cancelled'],
};

/**
 * StateEngine - manages state transitions and validation
 */
export class StateEngine {
  private runtime: Runtime;
  private eventLog: EventLog;
  private stateHistory: Map<string, ExecutionStatus[]> = new Map();

  constructor(runtime: Runtime) {
    this.runtime = runtime;
    this.eventLog = new EventLog();
    console.log('[StateEngine] Initialized');
  }

  /**
   * Transition state for an execution
   */
  transitionState(
    recordId: string,
    targetStatus: ExecutionStatus,
    data?: any
  ): boolean {
    const record = this.runtime.getExecutionRecord(recordId);
    if (!record) {
      throw new Error(`Record '${recordId}' not found`);
    }

    const currentStatus = record.status;

    // Initialize history if needed
    if (!this.stateHistory.has(recordId)) {
      this.stateHistory.set(recordId, [currentStatus]);
    }

    // Validate transition
    if (!this.isValidTransition(currentStatus, targetStatus)) {
      console.warn(
        `[StateEngine] Invalid transition: ${currentStatus} -> ${targetStatus}`
      );
      return false;
    }

    // Perform transition
    console.log(`[StateEngine] Transitioning: ${currentStatus} -> ${targetStatus}`);
    
    // Update record with new status and potentially endTime
    const terminalStates: ExecutionStatus[] = ['completed', 'failed', 'cancelled'];
    if (terminalStates.includes(targetStatus)) {
      // Get the store and update directly to ensure endTime is set
      const updates: any = { 
        status: targetStatus,
        endTime: Date.now()
      };
      this.runtime['executionStore'].updateRecord(recordId, updates);
    } else {
      this.runtime.updateExecutionStatus(recordId, targetStatus, data);
    }

    // Track history
    const history = this.stateHistory.get(recordId)!;
    history.push(targetStatus);

    // Log event
    this.logStateChange(recordId, currentStatus, targetStatus, data);

    return true;
  }

  /**
   * Check if a transition is valid
   */
  isValidTransition(from: ExecutionStatus, to: ExecutionStatus): boolean {
    const validTargets = VALID_TRANSITIONS[from];
    return validTargets && validTargets.includes(to);
  }

  /**
   * Get state history for an execution
   */
  getStateHistory(recordId: string): ExecutionStatus[] {
    return this.stateHistory.get(recordId) || [];
  }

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
  } {
    const record = this.runtime.getExecutionRecord(recordId);
    if (!record) {
      throw new Error(`Record '${recordId}' not found`);
    }

    const history = this.getStateHistory(recordId);
    const initialStatus = history.length > 0 ? history[0] : 'pending';

    return {
      recordId,
      initialStatus,
      currentStatus: record.status,
      stateHistory: history,
      events: this.eventLog.getEvents(recordId),
      duration: record.endTime ? record.endTime - record.startTime : Date.now() - record.startTime,
    };
  }

  /**
   * Validate complete lifecycle progression
   */
  validateLifecycleProgression(recordId: string): {
    valid: boolean;
    issues: string[];
  } {
    const record = this.runtime.getExecutionRecord(recordId);
    if (!record) {
      return {
        valid: false,
        issues: [`Record '${recordId}' not found`],
      };
    }

    const issues: string[] = [];
    const history = this.getStateHistory(recordId);

    // Check history length (should have at least one state after initialization)
    if (history.length < 1) {
      issues.push('No state history recorded');
    }

    // Initial state should be 'pending' based on record creation
    const initialState = record.status === 'pending' ? 'pending' : history.length > 0 ? history[0] : undefined;
    if (initialState && initialState !== 'pending') {
      // Only warn if we actually have history; freshly created records might not have history yet
      if (history.length > 1) {
        issues.push(`First transition should be FROM 'pending', but history starts with '${history[0]}'`);
      }
    }

    // Check transitions are valid
    for (let i = 1; i < history.length; i++) {
      const from = history[i - 1];
      const to = history[i];
      if (!this.isValidTransition(from, to)) {
        issues.push(`Invalid transition at index ${i}: ${from} -> ${to}`);
      }
    }

    // Check terminal states
    const terminalStates: ExecutionStatus[] = ['completed', 'failed', 'cancelled'];
    if (!terminalStates.includes(record.status)) {
      issues.push(`Execution not in terminal state: ${record.status}`);
    }

    // Check timing
    if (record.status !== 'pending' && !record.startTime) {
      issues.push('No start time recorded for non-pending execution');
    }

    if (terminalStates.includes(record.status) && !record.endTime) {
      issues.push('No end time recorded for terminal execution');
    }

    return {
      valid: issues.length === 0,
      issues,
    };
  }

  /**
   * Check if execution reached terminal state
   */
  isTerminal(recordId: string): boolean {
    const record = this.runtime.getExecutionRecord(recordId);
    if (!record) return false;

    const terminalStates: ExecutionStatus[] = ['completed', 'failed', 'cancelled'];
    return terminalStates.includes(record.status);
  }

  /**
   * Log state change event
   */
  private logStateChange(
    recordId: string,
    fromStatus: ExecutionStatus,
    toStatus: ExecutionStatus,
    data?: any
  ): void {
    this.eventLog.log(toStatus, recordId, {
      previousStatus: fromStatus,
      newStatus: toStatus,
      ...data,
    });
  }

  /**
   * Get transition rules
   */
  getTransitionRules(): Record<ExecutionStatus, ExecutionStatus[]> {
    return { ...VALID_TRANSITIONS };
  }

  /**
   * Is state recoverable?
   */
  isRecoverable(recordId: string): boolean {
    const record = this.runtime.getExecutionRecord(recordId);
    if (!record) return false;

    // Failed executions can be retried/recovered
    // Paused executions can be resumed
    // Cancelled executions cannot be recovered in this design
    return record.status === 'failed' || record.status === 'paused';
  }

  /**
   * Get recovery recommendations
   */
  getRecoveryRecommendations(recordId: string): string[] {
    const record = this.runtime.getExecutionRecord(recordId);
    if (!record) return [];

    const recommendations: string[] = [];

    if (record.status === 'failed') {
      recommendations.push('Retry execution with same parameters');
      recommendations.push('Review error logs and modify task definition');
      recommendations.push('Check agent availability and dependencies');
    }

    if (record.status === 'paused') {
      recommendations.push('Resume execution from current state');
      recommendations.push('Cancel and restart from beginning');
    }

    if (record.status === 'waiting_approval') {
      recommendations.push('Approve or reject the pending request');
      recommendations.push('Timeout if approval takes too long');
    }

    return recommendations;
  }
}
