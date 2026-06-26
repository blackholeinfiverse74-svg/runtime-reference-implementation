import { 
  Agent, 
  Task, 
  TaskDefinition, 
  ExecutionRecord, 
  ExecutionStatus,
  RuntimeConfig 
} from './types.js';
import { 
  AgentRegistry, 
  TaskRegistry, 
  ExecutionStore, 
  EventLog,
  ConfigurationManager 
} from './registries.js';
import { WorkerPool, Worker } from './worker.js';
import { generateId } from './utils.js';

/**
 * Runtime - Main execution runtime bootstrap and orchestration
 */
export class Runtime {
  private agentRegistry: AgentRegistry;
  private taskRegistry: TaskRegistry;
  private executionStore: ExecutionStore;
  private eventLog: EventLog;
  private configManager: ConfigurationManager;
  private workerPool: WorkerPool;
  private initialized: boolean = false;

  constructor(config?: Partial<RuntimeConfig>) {
    console.log('[Runtime] Initializing runtime...');
    
    this.configManager = new ConfigurationManager(config);
    this.agentRegistry = new AgentRegistry();
    this.taskRegistry = new TaskRegistry();
    this.executionStore = new ExecutionStore();
    this.eventLog = new EventLog();
    this.workerPool = new WorkerPool(
      this.configManager.getConfig().maxConcurrentExecutions
    );
    
    this.initialized = true;
    console.log('[Runtime] Runtime initialized successfully');
  }

  /**
   * Register an agent with the runtime
   */
  registerAgent(agent: Agent): void {
    if (!this.initialized) {
      throw new Error('Runtime not initialized');
    }
    this.agentRegistry.register(agent);
  }

  /**
   * Register a task definition with the runtime
   */
  registerTask(task: Task): void {
    if (!this.initialized) {
      throw new Error('Runtime not initialized');
    }
    this.taskRegistry.register(task);
  }

  /**
   * Get an agent by ID
   */
  getAgent(agentId: string): Agent {
    return this.agentRegistry.get(agentId);
  }

  /**
   * Get a task by ID
   */
  getTask(taskId: string): Task {
    return this.taskRegistry.get(taskId);
  }

  /**
   * Check if an agent exists
   */
  hasAgent(agentId: string): boolean {
    return this.agentRegistry.exists(agentId);
  }

  /**
   * Check if a task exists
   */
  hasTask(taskId: string): boolean {
    return this.taskRegistry.exists(taskId);
  }

  /**
   * Get all registered agents
   */
  getAgents(): Agent[] {
    return this.agentRegistry.getAll();
  }

  /**
   * Get all registered tasks
   */
  getTasks(): Task[] {
    return this.taskRegistry.getAll();
  }

  /**
   * Create a new execution record for a task
   */
  createExecutionRecord(taskId: string): ExecutionRecord {
    if (!this.taskRegistry.exists(taskId)) {
      throw new Error(`Task '${taskId}' not found`);
    }

    const recordId = generateId('exec');
    const record: ExecutionRecord = {
      id: recordId,
      taskId,
      status: 'pending',
      startTime: Date.now(),
      steps: [],
      events: [],
    };

    this.executionStore.saveRecord(record);
    this.eventLog.log('created', recordId, { taskId });
    
    return record;
  }

  /**
   * Get an execution record
   */
  getExecutionRecord(recordId: string): ExecutionRecord | undefined {
    return this.executionStore.getRecord(recordId);
  }

  /**
   * Update execution record status
   */
  updateExecutionStatus(recordId: string, status: ExecutionStatus, data?: any): void {
    const record = this.executionStore.getRecord(recordId);
    if (!record) {
      throw new Error(`Record '${recordId}' not found`);
    }

    this.executionStore.updateRecord(recordId, { status });
    this.eventLog.log(status, recordId, data);
  }

  /**
   * Get all execution records
   */
  getExecutionRecords(): ExecutionRecord[] {
    return this.executionStore.getAllRecords();
  }

  /**
   * Get execution records for a specific task
   */
  getExecutionRecordsByTask(taskId: string): ExecutionRecord[] {
    return this.executionStore.getAllRecords()
      .filter(r => r.taskId === taskId);
  }

  /**
   * Get event log for an execution
   */
  getExecutionEvents(recordId: string) {
    return this.eventLog.getEvents(recordId);
  }

  /**
   * Get all events
   */
  getAllEvents() {
    return this.eventLog.getAllEvents();
  }

  /**
   * Get worker pool
   */
  getWorkerPool(): WorkerPool {
    return this.workerPool;
  }

  /**
   * Get runtime configuration
   */
  getConfig(): RuntimeConfig {
    return this.configManager.getConfig();
  }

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
  } {
    return {
      initialized: this.initialized,
      agents: this.agentRegistry.getAll().length,
      tasks: this.taskRegistry.getAll().length,
      executions: this.executionStore.getAllRecords().length,
      workers: {
        total: this.workerPool.getTotalCount(),
        idle: this.workerPool.getIdleWorkers().length,
        working: this.workerPool.getWorkingWorkers().length,
      },
    };
  }

  /**
   * Shutdown the runtime gracefully
   */
  async shutdown(): Promise<void> {
    console.log('[Runtime] Shutting down...');
    this.workerPool.stopAll();
    this.initialized = false;
    console.log('[Runtime] Shutdown complete');
  }
}

/**
 * Export singleton for global access
 */
let runtimeInstance: Runtime | null = null;

export function initializeRuntime(config?: Partial<RuntimeConfig>): Runtime {
  if (runtimeInstance) {
    throw new Error('Runtime already initialized');
  }
  runtimeInstance = new Runtime(config);
  return runtimeInstance;
}

export function getRuntime(): Runtime {
  if (!runtimeInstance) {
    throw new Error('Runtime not initialized');
  }
  return runtimeInstance;
}
