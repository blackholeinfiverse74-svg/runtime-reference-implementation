/**
 * Utility functions for the runtime
 */
import { randomBytes } from 'crypto';
/**
 * Generate a simple unique ID
 */
export function generateId(prefix = 'id') {
    const timestamp = Date.now().toString(36);
    const random = randomBytes(4).toString('hex');
    return `${prefix}-${timestamp}-${random}`;
}
/**
 * Generate task ID
 */
export function generateTaskId() {
    return generateId('task');
}
/**
 * Generate execution record ID
 */
export function generateRecordId() {
    return generateId('exec');
}
/**
 * Generate step ID
 */
export function generateStepId() {
    return generateId('step');
}
/**
 * Generate approval request ID
 */
export function generateApprovalId() {
    return generateId('approval');
}
/**
 * Format duration in ms to readable string
 */
export function formatDuration(ms) {
    if (ms < 1000)
        return `${ms}ms`;
    if (ms < 60000)
        return `${(ms / 1000).toFixed(2)}s`;
    return `${(ms / 60000).toFixed(2)}m`;
}
/**
 * Format timestamp to readable string
 */
export function formatTimestamp(timestamp) {
    return new Date(timestamp).toISOString();
}
/**
 * Sleep utility for async operations
 */
export function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
/**
 * Retry utility with exponential backoff
 */
export async function retryWithBackoff(fn, maxAttempts = 3, backoffMs = 100, backoffMultiplier = 2) {
    let lastError = null;
    let delay = backoffMs;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await fn();
        }
        catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));
            if (attempt < maxAttempts) {
                console.log(`[Retry] Attempt ${attempt} failed, retrying in ${delay}ms...`);
                await sleep(delay);
                delay *= backoffMultiplier;
            }
        }
    }
    throw lastError;
}
/**
 * Create a timeout promise
 */
export function createTimeout(ms, message) {
    return new Promise((_, reject) => {
        setTimeout(() => {
            reject(new Error(message || `Operation timed out after ${ms}ms`));
        }, ms);
    });
}
//# sourceMappingURL=utils.js.map