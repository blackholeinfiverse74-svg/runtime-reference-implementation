import { WorkerState } from './types.js';
/**
 * Worker - represents a single execution worker in the pool
 */
export declare class Worker {
    private state;
    constructor(id: string);
    getId(): string;
    getState(): WorkerState;
    assignTask(taskId: string, recordId: string): void;
    pause(): void;
    resume(): void;
    complete(): void;
    stop(): void;
    isIdle(): boolean;
    isWorking(): boolean;
    isPaused(): boolean;
}
/**
 * WorkerPool - manages a pool of workers
 */
export declare class WorkerPool {
    private workers;
    private maxWorkers;
    constructor(maxWorkers?: number);
    private initializeWorkers;
    getIdleWorker(): Worker | null;
    getWorker(workerId: string): Worker;
    getAllWorkers(): Worker[];
    getWorkingWorkers(): Worker[];
    getIdleWorkers(): Worker[];
    getAvailableCount(): number;
    getTotalCount(): number;
    pauseAll(): void;
    resumeAll(): void;
    stopAll(): void;
}
//# sourceMappingURL=worker.d.ts.map