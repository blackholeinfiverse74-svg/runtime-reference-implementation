/**
 * Utility functions for the runtime
 */
/**
 * Generate a simple unique ID
 */
export declare function generateId(prefix?: string): string;
/**
 * Generate task ID
 */
export declare function generateTaskId(): string;
/**
 * Generate execution record ID
 */
export declare function generateRecordId(): string;
/**
 * Generate step ID
 */
export declare function generateStepId(): string;
/**
 * Generate approval request ID
 */
export declare function generateApprovalId(): string;
/**
 * Format duration in ms to readable string
 */
export declare function formatDuration(ms: number): string;
/**
 * Format timestamp to readable string
 */
export declare function formatTimestamp(timestamp: number): string;
/**
 * Sleep utility for async operations
 */
export declare function sleep(ms: number): Promise<void>;
/**
 * Retry utility with exponential backoff
 */
export declare function retryWithBackoff(fn: () => Promise<any>, maxAttempts?: number, backoffMs?: number, backoffMultiplier?: number): Promise<any>;
/**
 * Create a timeout promise
 */
export declare function createTimeout(ms: number, message?: string): Promise<never>;
//# sourceMappingURL=utils.d.ts.map