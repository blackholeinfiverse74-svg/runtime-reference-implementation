import { DemoHelper } from '../demo-helper.js';
/**
 * Scenario 3 - Human approval followed by successful completion
 * Demonstrates human approval workflow with pause/resume
 */
async function runScenario3() {
    const demo = new DemoHelper();
    try {
        // Setup: Register agents
        demo.registerAgent(demo.createSuccessAgent('init-agent', 'Initialization Service'));
        demo.registerAgent(demo.createSuccessAgent('approval-agent', 'Approval Gate'));
        demo.registerAgent(demo.createSuccessAgent('execute-agent', 'Execution Service'));
        // Setup: Create task
        const taskDef = {
            type: 'sequential',
            timeout: 20000,
            steps: [
                {
                    id: 'step-1-init',
                    agentId: 'init-agent',
                    input: { setup: 'initialize' },
                },
                {
                    id: 'step-2-approval-gate',
                    agentId: 'approval-agent',
                    input: { requiresApproval: true },
                },
                {
                    id: 'step-3-execute',
                    agentId: 'execute-agent',
                    input: { operation: 'critical-action' },
                },
            ],
        };
        const task = {
            id: 'task-approval',
            name: 'Critical Action with Approval',
            definition: taskDef,
            createdAt: Date.now(),
        };
        demo.registerTask(task);
        // Execute
        console.log('\n[Scenario 3] Starting human approval workflow...');
        const recordId = demo.getOrchestrator().enqueue(task.id).id;
        // Start execution
        await new Promise(resolve => setTimeout(resolve, 100));
        demo.getStateEngine().transitionState(recordId, 'running', { startedAt: Date.now() });
        // Simulate: Request approval after first step
        console.log('\n[Scenario 3] Requesting human approval...');
        const approvalRequest = demo
            .getApprovalRuntime()
            .requestApproval(task.id, recordId, 'step-2-approval-gate', 'Critical action requires approval', 10 // 10 second timeout
        );
        console.log(`\n[Scenario 3] Approval request created: ${approvalRequest.id}`);
        console.log(`[Scenario 3] Execution paused, waiting for approval...`);
        // Verify paused state
        const pausedRecord = demo.getRuntimeInstance().getExecutionRecord(recordId);
        console.log(`[Scenario 3] Current status: ${pausedRecord?.status}`);
        // Simulate: Approve after 2 seconds
        await new Promise(resolve => setTimeout(resolve, 2000));
        console.log('\n[Scenario 3] Approving request...');
        await demo.getApprovalRuntime().approve(approvalRequest.id, 'demo-approver', 'Approved for execution');
        // Verify resumed state
        const resumedRecord = demo.getRuntimeInstance().getExecutionRecord(recordId);
        console.log(`[Scenario 3] Current status: ${resumedRecord?.status}`);
        // Continue execution
        await new Promise(resolve => setTimeout(resolve, 500));
        const result = await demo.getExecutionEngine().executeTask(task.id, recordId);
        // Finalize
        if (result.success) {
            demo.getStateEngine().transitionState(recordId, 'completed', {
                result,
                message: 'Completed after approval',
                completedAt: Date.now(),
            });
        }
        else {
            demo.getStateEngine().transitionState(recordId, 'failed', { result, failedAt: Date.now() });
        }
        // Export approval workflow evidence
        const evidence = demo.getApprovalRuntime().exportApprovalEvidence(recordId);
        console.log(demo.formatDemoOutput('APPROVAL WORKFLOW EVIDENCE', `
Total Approval Requests: ${evidence.summary.totalApprovalRequests}
Approved Requests: ${evidence.summary.approvedRequests}
Rejected Requests: ${evidence.summary.rejectedRequests}
Pending Requests: ${evidence.summary.pendingRequests}
Average Decision Time: ${evidence.summary.averageDecisionTime.toFixed(0)}ms

Audit Log Entries: ${evidence.auditLog.length}
${evidence.auditLog
            .map(entry => `  ${entry.timestamp}: [${entry.type}] ${entry.message} (by ${entry.requestedBy})`)
            .join('\n')}
    `));
        // Results
        demo.printExecutionSummary(recordId);
        demo.printRuntimeStatus();
        console.log('\n✓ Scenario 3 COMPLETED WITH APPROVAL');
    }
    catch (error) {
        console.error('✗ Scenario 3 FAILED:', error);
        process.exit(1);
    }
    finally {
        await demo.cleanup();
    }
}
runScenario3();
//# sourceMappingURL=scenario-approval.js.map