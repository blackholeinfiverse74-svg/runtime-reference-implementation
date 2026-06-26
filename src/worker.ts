import { WorkerState } from './types.js';

/**
 * Worker - represents a single execution worker in the pool
 */
export class Worker {
  private state: WorkerState;

  constructor(id: string) {
    this.state = {
      id,
      status: 'idle',
    };
  }

  getId(): string {
    return this.state.id;
  }

  getState(): WorkerState {
    return { ...this.state };
  }

  assignTask(taskId: string, recordId: string): void {
    if (this.state.status !== 'idle') {
      throw new Error(`Worker ${this.state.id} is not idle (status: ${this.state.status})`);
    }
    this.state.status = 'working';
    this.state.currentTaskId = taskId;
    this.state.currentRecordId = recordId;
    this.state.assignedAt = Date.now();
  }

  pause(): void {
    if (this.state.status === 'working') {
      this.state.status = 'paused';
    }
  }

  resume(): void {
    if (this.state.status === 'paused') {
      this.state.status = 'working';
    }
  }

  complete(): void {
    this.state.status = 'idle';
    this.state.currentTaskId = undefined;
    this.state.currentRecordId = undefined;
    this.state.assignedAt = undefined;
  }

  stop(): void {
    this.state.status = 'stopped';
  }

  isIdle(): boolean {
    return this.state.status === 'idle';
  }

  isWorking(): boolean {
    return this.state.status === 'working';
  }

  isPaused(): boolean {
    return this.state.status === 'paused';
  }
}

/**
 * WorkerPool - manages a pool of workers
 */
export class WorkerPool {
  private workers: Map<string, Worker> = new Map();
  private maxWorkers: number;

  constructor(maxWorkers: number = 10) {
    this.maxWorkers = maxWorkers;
    this.initializeWorkers();
  }

  private initializeWorkers(): void {
    for (let i = 0; i < this.maxWorkers; i++) {
      const worker = new Worker(`worker-${i}`);
      this.workers.set(worker.getId(), worker);
    }
    console.log(`[WorkerPool] Initialized ${this.maxWorkers} workers`);
  }

  getIdleWorker(): Worker | null {
    for (const worker of this.workers.values()) {
      if (worker.isIdle()) {
        return worker;
      }
    }
    return null;
  }

  getWorker(workerId: string): Worker {
    const worker = this.workers.get(workerId);
    if (!worker) {
      throw new Error(`Worker '${workerId}' not found`);
    }
    return worker;
  }

  getAllWorkers(): Worker[] {
    return Array.from(this.workers.values());
  }

  getWorkingWorkers(): Worker[] {
    return Array.from(this.workers.values()).filter(w => w.isWorking());
  }

  getIdleWorkers(): Worker[] {
    return Array.from(this.workers.values()).filter(w => w.isIdle());
  }

  getAvailableCount(): number {
    return this.getIdleWorkers().length;
  }

  getTotalCount(): number {
    return this.workers.size;
  }

  pauseAll(): void {
    for (const worker of this.workers.values()) {
      worker.pause();
    }
  }

  resumeAll(): void {
    for (const worker of this.workers.values()) {
      worker.resume();
    }
  }

  stopAll(): void {
    for (const worker of this.workers.values()) {
      worker.stop();
    }
  }
}
