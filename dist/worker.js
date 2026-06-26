/**
 * Worker - represents a single execution worker in the pool
 */
export class Worker {
    constructor(id) {
        this.state = {
            id,
            status: 'idle',
        };
    }
    getId() {
        return this.state.id;
    }
    getState() {
        return { ...this.state };
    }
    assignTask(taskId, recordId) {
        if (this.state.status !== 'idle') {
            throw new Error(`Worker ${this.state.id} is not idle (status: ${this.state.status})`);
        }
        this.state.status = 'working';
        this.state.currentTaskId = taskId;
        this.state.currentRecordId = recordId;
        this.state.assignedAt = Date.now();
    }
    pause() {
        if (this.state.status === 'working') {
            this.state.status = 'paused';
        }
    }
    resume() {
        if (this.state.status === 'paused') {
            this.state.status = 'working';
        }
    }
    complete() {
        this.state.status = 'idle';
        this.state.currentTaskId = undefined;
        this.state.currentRecordId = undefined;
        this.state.assignedAt = undefined;
    }
    stop() {
        this.state.status = 'stopped';
    }
    isIdle() {
        return this.state.status === 'idle';
    }
    isWorking() {
        return this.state.status === 'working';
    }
    isPaused() {
        return this.state.status === 'paused';
    }
}
/**
 * WorkerPool - manages a pool of workers
 */
export class WorkerPool {
    constructor(maxWorkers = 10) {
        this.workers = new Map();
        this.maxWorkers = maxWorkers;
        this.initializeWorkers();
    }
    initializeWorkers() {
        for (let i = 0; i < this.maxWorkers; i++) {
            const worker = new Worker(`worker-${i}`);
            this.workers.set(worker.getId(), worker);
        }
        console.log(`[WorkerPool] Initialized ${this.maxWorkers} workers`);
    }
    getIdleWorker() {
        for (const worker of this.workers.values()) {
            if (worker.isIdle()) {
                return worker;
            }
        }
        return null;
    }
    getWorker(workerId) {
        const worker = this.workers.get(workerId);
        if (!worker) {
            throw new Error(`Worker '${workerId}' not found`);
        }
        return worker;
    }
    getAllWorkers() {
        return Array.from(this.workers.values());
    }
    getWorkingWorkers() {
        return Array.from(this.workers.values()).filter(w => w.isWorking());
    }
    getIdleWorkers() {
        return Array.from(this.workers.values()).filter(w => w.isIdle());
    }
    getAvailableCount() {
        return this.getIdleWorkers().length;
    }
    getTotalCount() {
        return this.workers.size;
    }
    pauseAll() {
        for (const worker of this.workers.values()) {
            worker.pause();
        }
    }
    resumeAll() {
        for (const worker of this.workers.values()) {
            worker.resume();
        }
    }
    stopAll() {
        for (const worker of this.workers.values()) {
            worker.stop();
        }
    }
}
//# sourceMappingURL=worker.js.map