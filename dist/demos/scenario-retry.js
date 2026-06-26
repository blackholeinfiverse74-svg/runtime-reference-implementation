import { DemoHelper } from '../demo-helper.js';
/**
 * Scenario 2 - Failure followed by retry
 * Demonstrates handling of failures and retry routing
 */
async function runScenario2() {
    const demo = new DemoHelper();
    try {
        // Setup: Register agents
        demo.registerAgent(demo.createFailingAgent('flaky-agent', 'Flaky Service'));
        demo.registerAgent(demo.createRetryAgent('retry-agent', 'Retry Service', 2));
        demo.registerAgent(demo.createSuccessAgent('fallback-agent', 'Fallback Service'));
        // Setup: Create task with retry and fallback routing
        const taskDef = {
            type: 'sequential',
            timeout: 15000,
            steps: [
                {
                    id: 'step-1-flaky',
                    agentId: 'flaky-agent',
                    input: { operation: 'risky' },
                    retryRouting: [
                        {
                            id: 'step-1-retry',
                            agentId: 'retry-agent',
                            input: { operation: 'retry' },
                        },
                    ],
                    fallbackRouting: [
                        {
                            id: 'step-1-fallback',
                            agentId: 'fallback-agent',
                            input: { operation: 'fallback' },
                        },
                    ],
                },
                {
                    id: 'step-2-complete',
                    agentId: 'fallback-agent',
                    input: { message: 'Recovered' },
                },
            ],
        };
        const task = {
            id: 'task-retry',
            name: 'Failure and Recovery Workflow',
            definition: taskDef,
            createdAt: Date.now(),
        };
        demo.registerTask(task);
        // Execute
        console.log('\n[Scenario 2] Starting failure and retry workflow...');
        const recordId = demo.getOrchestrator().enqueue(task.id).id;
        // Transition to running
        demo.getStateEngine().transitionState(recordId, 'running', { startedAt: Date.now() });
        // Simulate execution
        await new Promise(resolve => setTimeout(resolve, 100));
        const result = await demo.getExecutionEngine().executeTask(task.id, recordId);
        // Transition to completed if successful after retries
        if (result.success) {
            demo.getStateEngine().transitionState(recordId, 'completed', {
                result,
                message: 'Recovered from failure via retry routing',
                completedAt: Date.now(),
            });
        }
        else {
            demo.getStateEngine().transitionState(recordId, 'failed', { result, failedAt: Date.now() });
        }
        // Results
        demo.printExecutionSummary(recordId);
        demo.printRuntimeStatus();
        if (result.success) {
            console.log('\n✓ Scenario 2 COMPLETED WITH RECOVERY');
        }
        else {
            console.log('\n✗ Scenario 2 FAILED - Recovery attempt unsuccessful');
        }
    }
    catch (error) {
        console.error('✗ Scenario 2 ERROR:', error);
        process.exit(1);
    }
    finally {
        await demo.cleanup();
    }
}
runScenario2();
//# sourceMappingURL=scenario-retry.js.map