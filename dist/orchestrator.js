import { sleep, createTimeout } from './utils.js';
/**
 * TaskQueue - manages pending executions
 */
export class TaskQueue {
    constructor() {
        this.queue = [];
    }
    enqueue(execution) {
        this.queue.push(execution);
        // Sort by priority (higher first) and then by time added (FIFO for same priority)
        this.queue.sort((a, b) => {
            if (a.priority !== b.priority) {
                return b.priority - a.priority;
            }
            return a.addedAt - b.addedAt;
        });
    }
    dequeue() {
        return this.queue.shift() || null;
    }
    peek() {
        return this.queue[0] || null;
    }
    size() {
        return this.queue.length;
    }
    isEmpty() {
        return this.queue.length === 0;
    }
    remove(recordId) {
        const index = this.queue.findIndex(e => e.recordId === recordId);
        if (index >= 0) {
            this.queue.splice(index, 1);
            return true;
        }
        return false;
    }
    getAll() {
        return [...this.queue];
    }
    clear() {
        this.queue = [];
    }
}
/**
 * Orchestrator - manages task assignment and execution scheduling
 */
export class Orchestrator {
    constructor(runtime) {
        this.activeExecutions = new Map();
        this.running = false;
        this.schedulerInterval = null;
        this.runtime = runtime;
        this.queue = new TaskQueue();
        this.workerPool = runtime.getWorkerPool();
        console.log('[Orchestrator] Initialized');
    }
    /**
     * Start the orchestrator scheduler
     */
    async start() {
        if (this.running) {
            throw new Error('Orchestrator already running');
        }
        this.running = true;
        console.log('[Orchestrator] Starting scheduler...');
        // Run scheduler loop
        this.schedulerInterval = setInterval(() => {
            this.scheduleNext();
        }, 100);
    }
    /**
     * Stop the orchestrator
     */
    async stop() {
        if (!this.running) {
            return;
        }
        console.log('[Orchestrator] Stopping scheduler...');
        this.running = false;
        if (this.schedulerInterval) {
            clearInterval(this.schedulerInterval);
            this.schedulerInterval = null;
        }
        // Wait for all active executions to complete
        while (this.activeExecutions.size > 0) {
            await sleep(100);
        }
        console.log('[Orchestrator] Stopped');
    }
    /**
     * Enqueue a task for execution
     */
    enqueue(taskId, priority = 0) {
        if (!this.runtime.hasTask(taskId)) {
            throw new Error(`Task '${taskId}' not found`);
        }
        const record = this.runtime.createExecutionRecord(taskId);
        this.queue.enqueue({
            recordId: record.id,
            taskId,
            addedAt: Date.now(),
            priority,
        });
        console.log(`[Orchestrator] Enqueued task ${taskId} (record: ${record.id})`);
        this.runtime.updateExecutionStatus(record.id, 'pending', { queuedAt: Date.now() });
        return record;
    }
    /**
     * Cancel an execution
     */
    cancelExecution(recordId) {
        const execution = this.activeExecutions.get(recordId);
        if (execution) {
            execution.cancellationRequested = true;
            console.log(`[Orchestrator] Cancellation requested for ${recordId}`);
            return true;
        }
        // Try to remove from queue
        if (this.queue.remove(recordId)) {
            console.log(`[Orchestrator] Cancelled queued execution ${recordId}`);
            this.runtime.updateExecutionStatus(recordId, 'cancelled', { reason: 'cancelled_before_start' });
            return true;
        }
        return false;
    }
    /**
     * Pause an execution
     */
    pauseExecution(recordId) {
        const execution = this.activeExecutions.get(recordId);
        if (execution) {
            const worker = this.workerPool.getWorker(execution.workerId);
            worker.pause();
            this.runtime.updateExecutionStatus(recordId, 'paused', { pausedAt: Date.now() });
            console.log(`[Orchestrator] Paused execution ${recordId}`);
            return true;
        }
        return false;
    }
    /**
     * Resume an execution
     */
    resumeExecution(recordId) {
        const execution = this.activeExecutions.get(recordId);
        if (execution) {
            const worker = this.workerPool.getWorker(execution.workerId);
            worker.resume();
            this.runtime.updateExecutionStatus(recordId, 'running', { resumedAt: Date.now() });
            console.log(`[Orchestrator] Resumed execution ${recordId}`);
            return true;
        }
        return false;
    }
    /**
     * Get queue status
     */
    getQueueStatus() {
        return {
            queueSize: this.queue.size(),
            activeExecutions: this.activeExecutions.size,
            queuedItems: this.queue.getAll(),
            activeItems: Array.from(this.activeExecutions.values()),
        };
    }
    /**
     * Schedule next execution from queue
     */
    scheduleNext() {
        if (!this.running || this.queue.isEmpty()) {
            return;
        }
        const idleWorker = this.workerPool.getIdleWorker();
        if (!idleWorker) {
            return; // No available workers
        }
        const queued = this.queue.dequeue();
        if (!queued) {
            return;
        }
        // Assign to worker and execute
        this.executeOnWorker(queued, idleWorker);
    }
    /**
     * Execute a task on a specific worker
     */
    async executeOnWorker(queued, worker) {
        const { recordId, taskId } = queued;
        // Mark as active
        const execution = {
            recordId,
            taskId,
            workerId: worker.getId(),
            cancellationRequested: false,
        };
        this.activeExecutions.set(recordId, execution);
        // Assign to worker
        worker.assignTask(taskId, recordId);
        // Update status
        this.runtime.updateExecutionStatus(recordId, 'running', {
            workerId: worker.getId(),
            startedAt: Date.now()
        });
        try {
            // Execute the task
            await this.executeTask(taskId, recordId, execution);
        }
        catch (error) {
            this.runtime.updateExecutionStatus(recordId, 'failed', {
                error: error instanceof Error ? error.message : String(error),
                endedAt: Date.now()
            });
            console.error(`[Orchestrator] Task execution failed: ${error instanceof Error ? error.message : String(error)}`);
        }
        finally {
            // Release worker
            worker.complete();
            this.activeExecutions.delete(recordId);
        }
    }
    /**
     * Execute a complete task
     */
    async executeTask(taskId, recordId, execution) {
        const task = this.runtime.getTask(taskId);
        const timeout = task.definition.timeout || this.runtime.getConfig().defaultTimeout;
        try {
            // Execute with timeout
            await Promise.race([
                this.executeTaskDefinition(task, recordId, execution),
                createTimeout(timeout, `Task execution timeout after ${timeout}ms`)
            ]);
            // Mark as completed if not already updated
            const record = this.runtime.getExecutionRecord(recordId);
            if (record && record.status === 'running') {
                this.runtime.updateExecutionStatus(recordId, 'completed', {
                    completedAt: Date.now()
                });
            }
        }
        catch (error) {
            if (execution.cancellationRequested) {
                this.runtime.updateExecutionStatus(recordId, 'cancelled', {
                    reason: 'cancellation_during_execution',
                    error: error instanceof Error ? error.message : String(error)
                });
            }
            else {
                throw error;
            }
        }
    }
    /**
     * Execute task definition (placeholder for now)
     */
    async executeTaskDefinition(task, recordId, execution) {
        // This will be implemented in the Execution Engine (Phase 3)
        console.log(`[Orchestrator] Executing task definition for ${task.id}`);
        // For now, just update to waiting for execution engine
        const record = this.runtime.getExecutionRecord(recordId);
        if (record && record.status === 'running') {
            // Task will be executed by the execution engine
        }
    }
    /**
     * Is orchestrator running?
     */
    isRunning() {
        return this.running;
    }
}
//# sourceMappingURL=orchestrator.js.map