import { AgentRegistry, TaskRegistry, ExecutionStore, EventLog, ConfigurationManager } from './registries.js';
import { WorkerPool } from './worker.js';
import { generateId } from './utils.js';
/**
 * Runtime - Main execution runtime bootstrap and orchestration
 */
export class Runtime {
    constructor(config) {
        this.initialized = false;
        console.log('[Runtime] Initializing runtime...');
        this.configManager = new ConfigurationManager(config);
        this.agentRegistry = new AgentRegistry();
        this.taskRegistry = new TaskRegistry();
        this.executionStore = new ExecutionStore();
        this.eventLog = new EventLog();
        this.workerPool = new WorkerPool(this.configManager.getConfig().maxConcurrentExecutions);
        this.initialized = true;
        console.log('[Runtime] Runtime initialized successfully');
    }
    /**
     * Register an agent with the runtime
     */
    registerAgent(agent) {
        if (!this.initialized) {
            throw new Error('Runtime not initialized');
        }
        this.agentRegistry.register(agent);
    }
    /**
     * Register a task definition with the runtime
     */
    registerTask(task) {
        if (!this.initialized) {
            throw new Error('Runtime not initialized');
        }
        this.taskRegistry.register(task);
    }
    /**
     * Get an agent by ID
     */
    getAgent(agentId) {
        return this.agentRegistry.get(agentId);
    }
    /**
     * Get a task by ID
     */
    getTask(taskId) {
        return this.taskRegistry.get(taskId);
    }
    /**
     * Check if an agent exists
     */
    hasAgent(agentId) {
        return this.agentRegistry.exists(agentId);
    }
    /**
     * Check if a task exists
     */
    hasTask(taskId) {
        return this.taskRegistry.exists(taskId);
    }
    /**
     * Get all registered agents
     */
    getAgents() {
        return this.agentRegistry.getAll();
    }
    /**
     * Get all registered tasks
     */
    getTasks() {
        return this.taskRegistry.getAll();
    }
    /**
     * Create a new execution record for a task
     */
    createExecutionRecord(taskId) {
        if (!this.taskRegistry.exists(taskId)) {
            throw new Error(`Task '${taskId}' not found`);
        }
        const recordId = generateId('exec');
        const record = {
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
    getExecutionRecord(recordId) {
        return this.executionStore.getRecord(recordId);
    }
    /**
     * Update execution record status
     */
    updateExecutionStatus(recordId, status, data) {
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
    getExecutionRecords() {
        return this.executionStore.getAllRecords();
    }
    /**
     * Get execution records for a specific task
     */
    getExecutionRecordsByTask(taskId) {
        return this.executionStore.getAllRecords()
            .filter(r => r.taskId === taskId);
    }
    /**
     * Get event log for an execution
     */
    getExecutionEvents(recordId) {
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
    getWorkerPool() {
        return this.workerPool;
    }
    /**
     * Get runtime configuration
     */
    getConfig() {
        return this.configManager.getConfig();
    }
    /**
     * Get runtime status
     */
    getStatus() {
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
    async shutdown() {
        console.log('[Runtime] Shutting down...');
        this.workerPool.stopAll();
        this.initialized = false;
        console.log('[Runtime] Shutdown complete');
    }
}
/**
 * Export singleton for global access
 */
let runtimeInstance = null;
export function initializeRuntime(config) {
    if (runtimeInstance) {
        throw new Error('Runtime already initialized');
    }
    runtimeInstance = new Runtime(config);
    return runtimeInstance;
}
export function getRuntime() {
    if (!runtimeInstance) {
        throw new Error('Runtime not initialized');
    }
    return runtimeInstance;
}
//# sourceMappingURL=runtime.js.map