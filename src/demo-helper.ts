import {
  Runtime,
  Agent,
  Task,
  ExecutionResult,
  formatDuration,
  formatTimestamp
} from './index.js';
import { Orchestrator } from './orchestrator.js';
import { ExecutionEngine } from './execution-engine.js';
import { StateEngine } from './state-engine.js';
import { HumanApprovalRuntime } from './approval-runtime.js';
import { ReplayPrototype } from './replay.js';

/**
 * Demo helper for running demonstrations
 */
export class DemoHelper {
  private runtime: Runtime;
  private orchestrator: Orchestrator;
  private executionEngine: ExecutionEngine;
  private stateEngine: StateEngine;
  private approvalRuntime: HumanApprovalRuntime;
  private replayPrototype: ReplayPrototype;

  constructor() {
    this.runtime = new Runtime({
      maxConcurrentExecutions: 5,
      defaultTimeout: 30000,
      enableReplay: true,
    });

    this.orchestrator = new Orchestrator(this.runtime);
    this.executionEngine = new ExecutionEngine(this.runtime);
    this.stateEngine = new StateEngine(this.runtime);
    this.approvalRuntime = new HumanApprovalRuntime(
      this.runtime,
      this.orchestrator,
      this.stateEngine
    );
    this.replayPrototype = new ReplayPrototype(this.runtime, this.stateEngine);

    console.log('\n' + '='.repeat(80));
    console.log('RUNTIME DEMONSTRATION STARTED');
    console.log('='.repeat(80) + '\n');
  }

  getRuntimeInstance(): Runtime {
    return this.runtime;
  }

  getRuntime(): Runtime {
    return this.runtime;
  }

  getOrchestrator(): Orchestrator {
    return this.orchestrator;
  }

  getExecutionEngine(): ExecutionEngine {
    return this.executionEngine;
  }

  getStateEngine(): StateEngine {
    return this.stateEngine;
  }

  getApprovalRuntime(): HumanApprovalRuntime {
    return this.approvalRuntime;
  }

  getReplayPrototype(): ReplayPrototype {
    return this.replayPrototype;
  }

  /**
   * Register demo agent
   */
  registerAgent(agent: Agent): void {
    this.runtime.registerAgent(agent);
  }

  /**
   * Register demo task
   */
  registerTask(task: Task): void {
    this.runtime.registerTask(task);
  }

  /**
   * Create a simple success agent
   */
  createSuccessAgent(agentId: string, name: string, delayMs: number = 100): Agent {
    return {
      id: agentId,
      name,
      handler: async (input: any): Promise<ExecutionResult> => {
        const start = Date.now();
        await new Promise(resolve => setTimeout(resolve, delayMs));
        return {
          success: true,
          output: { input, message: `${name} completed successfully` },
          duration: Date.now() - start,
          timestamp: Date.now(),
        };
      },
    };
  }

  /**
   * Create a failing agent
   */
  createFailingAgent(agentId: string, name: string, delayMs: number = 100): Agent {
    return {
      id: agentId,
      name,
      handler: async (input: any): Promise<ExecutionResult> => {
        const start = Date.now();
        await new Promise(resolve => setTimeout(resolve, delayMs));
        return {
          success: false,
          output: null,
          error: new Error(`${name} failed`),
          duration: Date.now() - start,
          timestamp: Date.now(),
        };
      },
    };
  }

  /**
   * Create a retry agent (fails first N times, then succeeds)
   */
  createRetryAgent(agentId: string, name: string, failCount: number = 2): Agent {
    let attempts = 0;
    return {
      id: agentId,
      name,
      handler: async (input: any): Promise<ExecutionResult> => {
        const start = Date.now();
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 50));

        if (attempts <= failCount) {
          return {
            success: false,
            output: null,
            error: new Error(`${name} failed (attempt ${attempts})`),
            duration: Date.now() - start,
            timestamp: Date.now(),
          };
        }

        return {
          success: true,
          output: { recovered: true, attempts, message: `${name} recovered after ${attempts} attempts` },
          duration: Date.now() - start,
          timestamp: Date.now(),
        };
      },
      retryPolicy: {
        maxAttempts: 3,
        backoffMs: 100,
        backoffMultiplier: 2,
      },
    };
  }

  /**
   * Create a data processing agent
   */
  createProcessingAgent(agentId: string, name: string, processName: string): Agent {
    return {
      id: agentId,
      name,
      handler: async (input: any): Promise<ExecutionResult> => {
        const start = Date.now();
        await new Promise(resolve => setTimeout(resolve, 150));
        return {
          success: true,
          output: {
            processName,
            input,
            processed: true,
            timestamp: Date.now(),
          },
          duration: Date.now() - start,
          timestamp: Date.now(),
        };
      },
    };
  }

  /**
   * Format demo output
   */
  formatDemoOutput(title: string, content: string): string {
    return `\n${'─'.repeat(80)}\n${title}\n${'─'.repeat(80)}\n${content}\n`;
  }

  /**
   * Print execution summary
   */
  printExecutionSummary(recordId: string): void {
    const record = this.runtime.getExecutionRecord(recordId);
    if (!record) {
      console.log(`Record '${recordId}' not found`);
      return;
    }

    const lifecycle = this.stateEngine.getExecutionLifecycle(recordId);
    const validation = this.stateEngine.validateLifecycleProgression(recordId);

    console.log(this.formatDemoOutput('EXECUTION SUMMARY', `
Record ID: ${record.id}
Task ID: ${record.taskId}
Status: ${record.status}
Started: ${formatTimestamp(record.startTime)}
${record.endTime ? `Ended: ${formatTimestamp(record.endTime)}\n` : ''}
${record.endTime ? `Duration: ${formatDuration(record.endTime - record.startTime)}\n` : ''}
State History: ${lifecycle.stateHistory.join(' → ')}
Events: ${lifecycle.events.length} total

Lifecycle Validation: ${validation.valid ? '✓ Valid' : '✗ Invalid'}
${validation.issues.length > 0 ? `Issues:\n${validation.issues.map(i => `  - ${i}`).join('\n')}` : ''}
    `));
  }

  /**
   * Print runtime status
   */
  printRuntimeStatus(): void {
    const status = this.runtime.getStatus();
    console.log(this.formatDemoOutput('RUNTIME STATUS', `
Initialized: ${status.initialized}
Registered Agents: ${status.agents}
Registered Tasks: ${status.tasks}
Total Executions: ${status.executions}
Workers Total: ${status.workers.total}
Workers Idle: ${status.workers.idle}
Workers Working: ${status.workers.working}
    `));
  }

  /**
   * Cleanup demo
   */
  async cleanup(): Promise<void> {
    console.log('\nCleaning up demo resources...');
    await this.approvalRuntime.cleanup();
    await this.orchestrator.stop();
    await this.runtime.shutdown();
    console.log('Cleanup complete\n');
  }
}
