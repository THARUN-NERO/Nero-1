/**
 * Cascade Service - Multi-File Agentic AI
 * Inspired by Windsurf's Cascade technology
 * Plan → Execute → Verify loop for complex multi-file operations
 */

import { streamAIResponse, createStreamController } from './streamingAI'
import { getIndex, getContextForLine } from './codebaseIndexer'

export interface CascadeTask {
    id: string
    description: string
    status: 'planning' | 'executing' | 'verifying' | 'complete' | 'error'
    plan: CascadePlan | null
    changes: FileChange[]
    errors: string[]
}

export interface CascadePlan {
    goal: string
    steps: PlanStep[]
    estimatedComplexity: 'low' | 'medium' | 'high'
    affectedFiles: string[]
}

export interface PlanStep {
    id: number
    action: 'create' | 'modify' | 'delete' | 'move'
    file: string
    description: string
    completed: boolean
}

export interface FileChange {
    file: string
    type: 'create' | 'modify' | 'delete'
    content?: string
    diff?: string
}

export type CascadeCallback = (task: CascadeTask) => void

let currentTask: CascadeTask | null = null
let abortController: AbortController | null = null

/**
 * Start a new Cascade task
 */
export async function startCascade(
    userRequest: string,
    projectFiles: Map<string, string>,
    callback: CascadeCallback
): Promise<CascadeTask> {
    // Create task
    currentTask = {
        id: crypto.randomUUID(),
        description: userRequest,
        status: 'planning',
        plan: null,
        changes: [],
        errors: []
    }

    callback(currentTask)
    abortController = createStreamController()

    try {
        // Phase 1: Planning
        const plan = await generatePlan(userRequest, projectFiles)
        currentTask.plan = plan
        currentTask.status = 'executing'
        callback(currentTask)

        // Phase 2: Execution
        for (const step of plan.steps) {
            if (abortController.signal.aborted) break

            const change = await executeStep(step, projectFiles)
            if (change) {
                currentTask.changes.push(change)
                step.completed = true
                callback(currentTask)
            }
        }

        // Phase 3: Verification
        currentTask.status = 'verifying'
        callback(currentTask)

        const verified = await verifyChanges(currentTask.changes, projectFiles)
        if (!verified.success) {
            currentTask.errors.push(...verified.errors)
        }

        currentTask.status = 'complete'
        callback(currentTask)

    } catch (error) {
        currentTask.status = 'error'
        currentTask.errors.push((error as Error).message)
        callback(currentTask)
    }

    return currentTask
}

/**
 * Cancel current Cascade task
 */
export function cancelCascade(): void {
    if (abortController) {
        abortController.abort()
        abortController = null
    }
    if (currentTask) {
        currentTask.status = 'error'
        currentTask.errors.push('Cancelled by user')
    }
}

/**
 * Generate a plan for the task
 */
async function generatePlan(
    request: string,
    files: Map<string, string>
): Promise<CascadePlan> {
    const index = getIndex()
    const fileList = Array.from(files.keys()).join('\n')

    const prompt = `You are an expert software architect. Analyze this request and create a detailed execution plan.

## User Request
${request}

## Available Files
${fileList}

## Current Codebase Context
${index ? `${index.symbolTable.size} symbols indexed across ${index.files.size} files` : 'No index available'}

## Instructions
Create a JSON plan with this structure:
{
  "goal": "Brief summary of what we're accomplishing",
  "estimatedComplexity": "low" | "medium" | "high",
  "steps": [
    {
      "id": 1,
      "action": "create" | "modify" | "delete" | "move",
      "file": "path/to/file.ts",
      "description": "What this step does"
    }
  ],
  "affectedFiles": ["list", "of", "files"]
}

Respond ONLY with valid JSON, no markdown.`

    let planJson = ''

    await streamAIResponse(
        prompt,
        {
            onToken: (token) => { planJson += token },
            onComplete: () => { },
            onError: (error) => { throw error }
        },
        abortController?.signal
    )

    // Parse JSON
    try {
        const parsed = JSON.parse(planJson.trim())
        return {
            goal: parsed.goal || request,
            estimatedComplexity: parsed.estimatedComplexity || 'medium',
            steps: (parsed.steps || []).map((s: any, i: number) => ({
                id: i + 1,
                action: s.action || 'modify',
                file: s.file || '',
                description: s.description || '',
                completed: false
            })),
            affectedFiles: parsed.affectedFiles || []
        }
    } catch {
        // Fallback plan
        return {
            goal: request,
            estimatedComplexity: 'medium',
            steps: [{ id: 1, action: 'modify', file: 'src/App.tsx', description: request, completed: false }],
            affectedFiles: ['src/App.tsx']
        }
    }
}

/**
 * Execute a single plan step
 */
async function executeStep(
    step: PlanStep,
    files: Map<string, string>
): Promise<FileChange | null> {
    const existingContent = files.get(step.file) || ''
    const context = getContextForLine(step.file, 1, 10)

    const prompt = `You are an expert developer. Execute this task:

## Task
${step.description}

## File: ${step.file}
## Action: ${step.action}

## Current Content
\`\`\`
${existingContent.slice(0, 3000)}
\`\`\`

## Context
${context}

## Instructions
${step.action === 'create' ? 'Generate the complete file content.' :
            step.action === 'modify' ? 'Generate the complete updated file content.' :
                step.action === 'delete' ? 'Confirm deletion by responding with "DELETE".' :
                    'Generate the complete file content for the new location.'}

Respond with ONLY the file content, no explanations or markdown code blocks.`

    let newContent = ''

    await streamAIResponse(
        prompt,
        {
            onToken: (token) => { newContent += token },
            onComplete: () => { },
            onError: (error) => { throw error }
        },
        abortController?.signal
    )

    if (step.action === 'delete') {
        return { file: step.file, type: 'delete' }
    }

    return {
        file: step.file,
        type: step.action === 'create' ? 'create' : 'modify',
        content: newContent.trim()
    }
}

/**
 * Verify all changes
 */
async function verifyChanges(
    changes: FileChange[],
    _originalFiles: Map<string, string>
): Promise<{ success: boolean; errors: string[] }> {
    const errors: string[] = []

    for (const change of changes) {
        if (change.type === 'create' || change.type === 'modify') {
            // Basic syntax check
            if (change.file.endsWith('.ts') || change.file.endsWith('.tsx')) {
                // Check for obvious errors
                if (!change.content || change.content.length < 10) {
                    errors.push(`${change.file}: Content too short or empty`)
                }
                if (change.content?.includes('```')) {
                    errors.push(`${change.file}: Contains markdown code blocks (not valid code)`)
                }
            }
        }
    }

    return { success: errors.length === 0, errors }
}

/**
 * Apply changes to project
 */
export function applyChanges(
    changes: FileChange[],
    _files: Map<string, string>
): Map<string, string> {
    const newFiles = new Map(_files)

    for (const change of changes) {
        if (change.type === 'delete') {
            newFiles.delete(change.file)
        } else if (change.content) {
            newFiles.set(change.file, change.content)
        }
    }

    return newFiles
}

/**
 * Rollback changes
 */
export function rollbackChanges(
    originalFiles: Map<string, string>,
    _changes: FileChange[]
): Map<string, string> {
    // Simply return original files - changes param kept for API compatibility
    return new Map(originalFiles)
}

/**
 * Get current task status
 */
export function getCurrentTask(): CascadeTask | null {
    return currentTask
}
