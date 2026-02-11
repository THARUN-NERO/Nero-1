/**
 * Repair Prompt Generator
 * THE KILLER FEATURE - Generates copy-ready prompts for ANY LLM
 * Transforms detected issues into actionable, context-rich prompts
 */

import { CodeIssue, IssueReport } from './issueDetection'

export interface RepairPrompt {
    id: string
    title: string
    prompt: string
    context: PromptContext
    priority: 'error' | 'warning' | 'info'
    estimatedComplexity: 'simple' | 'moderate' | 'complex'
    tags: string[]
}

export interface PromptContext {
    filePath: string
    language: string
    surroundingCode?: string
    imports?: string[]
    exports?: string[]
    relatedFiles?: string[]
}

export interface ProjectContext {
    files: Map<string, string>
    projectType?: string
    packageJson?: Record<string, unknown>
    dependencies?: string[]
}

/**
 * Generate a repair prompt from an issue
 */
export function generateRepairPrompt(
    issue: CodeIssue,
    context: PromptContext
): RepairPrompt {
    const prompt = buildPromptFromIssue(issue, context)

    return {
        id: crypto.randomUUID(),
        title: `Fix: ${issue.message.slice(0, 60)}${issue.message.length > 60 ? '...' : ''}`,
        prompt,
        context,
        priority: issue.severity,
        estimatedComplexity: estimateComplexity(issue),
        tags: generateTags(issue, context)
    }
}

function buildPromptFromIssue(issue: CodeIssue, ctx: PromptContext): string {
    const line = issue.line || 0

    // Security issues (TS008, TS009)
    if (issue.id === 'TS008' || issue.id === 'TS009') {
        return `## Task: Fix Security Vulnerability

**File:** \`${ctx.filePath}\`
**Line:** ${line}
**Severity:** ${issue.severity.toUpperCase()}

### Security Issue
${issue.message}

### Found Code
\`\`\`
${issue.code}
\`\`\`

### Requirements
1. Remove the hardcoded secret
2. Use environment variables instead
3. Add to .gitignore if needed

### Suggested .env Entry
\`\`\`bash
SECRET_KEY=your_value_here
\`\`\`

### Updated Code Pattern
\`\`\`${ctx.language}
const secret = process.env.SECRET_KEY
\`\`\`
`
    }

    // Undefined reference (TS011)
    if (issue.id === 'TS011') {
        return `## Task: Fix Undefined Reference

**File:** \`${ctx.filePath}\`
**Identifier:** \`${issue.code}\`

### Problem
The identifier \`${issue.code}\` is used but not imported or defined.

### Current Imports
\`\`\`${ctx.language}
${ctx.imports?.join('\n') || '// No imports detected'}
\`\`\`

### Requirements
1. Add the correct import statement for \`${issue.code}\`
2. Or define \`${issue.code}\` locally if it should be a new function/variable

### Context
\`\`\`${ctx.language}
${ctx.surroundingCode || '// Code context not available'}
\`\`\`
`
    }

    // Console/debugger statements (TS001, TS006)
    if (issue.id === 'TS001' || issue.id === 'TS006') {
        return `## Task: Remove Debug Statement

**File:** \`${ctx.filePath}\`
**Line:** ${line}

### Issue
${issue.message}

### Code to Remove
\`\`\`${ctx.language}
${issue.code}
\`\`\`

### Action
Simply delete this line before production deployment.
`
    }

    // React useEffect without deps (REACT004)
    if (issue.id === 'REACT004') {
        return `## Task: Fix useEffect Dependency Array

**File:** \`${ctx.filePath}\`
**Line:** ${line}

### Problem
${issue.message}

### Current Code
\`\`\`${ctx.language}
${issue.code}
\`\`\`

### Requirements
1. Add an empty array \`[]\` if the effect should only run once on mount
2. Or list the specific dependencies that should trigger re-runs

### Example Fix
\`\`\`${ctx.language}
useEffect(() => {
  // Your effect code
}, [dependency1, dependency2]) // Add your dependencies
\`\`\`

### Context
\`\`\`${ctx.language}
${ctx.surroundingCode || '// Code context not available'}
\`\`\`
`
    }

    // Generic issue template
    return `## Task: Fix Code Issue

**File:** \`${ctx.filePath}\`
**Line:** ${line}
**Severity:** ${issue.severity}
**Code:** ${issue.id}

### Issue
${issue.message}

### Problem Code
\`\`\`${ctx.language}
${issue.code}
\`\`\`

### Requirements
${issue.fix?.description || '1. Review and fix the issue\n2. Ensure code quality\n3. Test after fixing'}

### Context
\`\`\`${ctx.language}
${ctx.surroundingCode || '// Code context not available'}
\`\`\`
`
}

/**
 * Generate prompts for all issues in a report
 */
export function generateRepairPrompts(
    report: IssueReport,
    fileContent: string
): RepairPrompt[] {
    const lines = fileContent.split('\n')
    const imports = lines.filter(l => l.match(/^import\s/)).slice(0, 10)

    return report.issues.map(issue => {
        const startLine = Math.max(0, (issue.line || 1) - 5)
        const endLine = Math.min(lines.length, (issue.line || 1) + 5)

        return generateRepairPrompt(issue, {
            filePath: report.filePath,
            language: report.language,
            surroundingCode: lines.slice(startLine, endLine).join('\n'),
            imports
        })
    })
}

/**
 * Generate a comprehensive project repair prompt
 */
export function generateProjectRepairPrompt(
    reports: Map<string, IssueReport>
): string {
    let totalIssues = 0
    let errors = 0
    let warnings = 0
    let infos = 0

    const issuesByType = new Map<string, { count: number; message: string }>()

    reports.forEach(report => {
        report.issues.forEach(issue => {
            totalIssues++
            if (issue.severity === 'error') errors++
            else if (issue.severity === 'warning') warnings++
            else infos++

            const existing = issuesByType.get(issue.id) || { count: 0, message: issue.message }
            issuesByType.set(issue.id, { count: existing.count + 1, message: issue.message })
        })
    })

    let prompt = `# Project Repair Plan

## Summary
- **Total Issues:** ${totalIssues}
- **Errors:** ${errors}
- **Warnings:** ${warnings}
- **Info:** ${infos}

## Issues by Type

`

    const sortedIssues = Array.from(issuesByType.entries())
        .sort((a, b) => b[1].count - a[1].count)

    for (const [id, data] of sortedIssues) {
        prompt += `- **${id}** (${data.count}x): ${data.message}\n`
    }

    prompt += `
## Files Affected

`

    reports.forEach((report, filePath) => {
        if (report.issues.length > 0) {
            prompt += `- \`${filePath}\`: ${report.issues.length} issue(s)\n`
        }
    })

    prompt += `
## Recommended Fix Order

1. Security issues (hardcoded secrets, API keys)
2. Errors (undefined references, syntax issues)
3. Warnings (console statements, React issues)
4. Info items (TODOs, style issues)

## Commands to Run After Fixes

\`\`\`bash
npm install        # Install any new dependencies
npm run build      # Verify build passes
npm test           # Run test suite
\`\`\`
`

    return prompt
}

// Helper functions

function estimateComplexity(issue: CodeIssue): 'simple' | 'moderate' | 'complex' {
    const simpleIds = ['TS001', 'TS006', 'TS007'] // Remove statements
    const moderateIds = ['TS002', 'TS011', 'REACT004'] // Requires thought

    if (simpleIds.includes(issue.id)) return 'simple'
    if (moderateIds.includes(issue.id)) return 'moderate'
    return 'simple'
}

function generateTags(issue: CodeIssue, context: PromptContext): string[] {
    const tags = [issue.id, issue.severity, context.language]

    if (issue.id === 'TS008' || issue.id === 'TS009') {
        tags.push('security')
    }
    if (issue.id.startsWith('REACT')) {
        tags.push('react')
    }
    if (issue.id === 'TS011') {
        tags.push('imports')
    }

    return tags
}

/**
 * Copy prompt to clipboard (browser)
 */
export async function copyPromptToClipboard(prompt: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(prompt)
        return true
    } catch {
        return false
    }
}
