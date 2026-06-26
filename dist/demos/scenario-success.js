import { DemoHelper } from '../demo-helper.js';
/**
 * Scenario 1 - Successful execution
 * Demonstrates a simple sequential workflow that completes successfully
 */
async function runScenario1() {
    const demo = new DemoHelper();
    try {
        // Setup: Register agents
        demo.registerAgent(demo.createSuccessAgent('validate-agent', 'Data Validator'));
        demo.registerAgent(demo.createSuccessAgent('process-agent', 'Data Processor'));
        demo.registerAgent(demo.createSuccessAgent('store-agent', 'Data Store'));
        // Setup: Create and register task
        const taskDef = {
            type: 'sequential',
            timeout: 10000,
            steps: [
                {
                    id: 'step-1-validate',
                    agentId: 'validate-agent',
                    input: { data: 'sample-data' },
                },
                {
                    id: 'step-2-process',
                    agentId: 'process-agent',
                    input: { operation: 'transform' },
                },
                {
                    id: 'step-3-store',
                    agentId: 'store-agent',
                    input: { destination: 'database' },
                },
            ],
        };
        const task = {
            id: 'task-success',
            name: 'Successful Data Pipeline',
            definition: taskDef,
            createdAt: Date.now(),
        };
        demo.registerTask(task);
        // Execute
        console.log('\n[Scenario 1] Starting successful execution workflow...');
        const recordId = demo.getOrchestrator().enqueue(task.id).id;
        // Transition to running
        demo.getStateEngine().transitionState(recordId, 'running', { startedAt: Date.now() });
        // Simulate execution
        await new Promise(resolve => setTimeout(resolve, 100));
        const result = await demo.getExecutionEngine().executeTask(task.id, recordId);
        // Transition to completed if successful
        if (result.success) {
            demo.getStateEngine().transitionState(recordId, 'completed', { result, completedAt: Date.now() });
        }
        else {
            demo.getStateEngine().transitionState(recordId, 'failed', { result, failedAt: Date.now() });
        }
        // Results
        demo.printExecutionSummary(recordId);
        demo.printRuntimeStatus();
        console.log('\n✓ Scenario 1 COMPLETED SUCCESSFULLY');
    }
    catch (error) {
        console.error('✗ Scenario 1 FAILED:', error);
        process.exit(1);
    }
    finally {
        await demo.cleanup();
    }
}
runScenario1();
//# sourceMappingURL=scenario-success.js.map