/**
 * Issue Detection Service
 * Identifies common problems in code and suggests repairs
 */

import { detectLanguage } from './codeAnalysis'
import { extractImports, extractExports } from './dependencyAnalysis'

export type IssueSeverity = 'error' | 'warning' | 'info'

export interface CodeIssue {
    id: string
    severity: IssueSeverity
    message: string
    line?: number
    column?: number
    code: string
    fix?: IssueFix
}

export interface IssueFix {
    description: string
    replacement?: string
    action?: 'add' | 'remove' | 'replace'
}

export interface IssueReport {
    filePath: string
    language: string
    issues: CodeIssue[]
    score: number // 0-100
}

// Common issue patterns for TypeScript/JavaScript
const TS_ISSUES = [
    {
        id: 'TS001',
        pattern: /console\.(log|warn|error|debug)\(/g,
        message: 'Console statement found - remove before production',
        severity: 'warning' as IssueSeverity,
        fix: { description: 'Remove console statement', action: 'remove' as const },
    },
    {
        id: 'TS002',
        pattern: /\bany\b(?=\s*[;,)\]:}]|\s*$)/gm,
        message: 'Using `any` type - consider using a specific type',
        severity: 'warning' as IssueSeverity,
    },
    {
        id: 'TS003',
        pattern: /\/\/\s*TODO\b/gi,
        message: 'TODO comment found',
        severity: 'info' as IssueSeverity,
    },
    {
        id: 'TS004',
        pattern: /\/\/\s*FIXME\b/gi,
        message: 'FIXME comment found - potential bug',
        severity: 'warning' as IssueSeverity,
    },
    {
        id: 'TS005',
        pattern: /\beval\s*\(/g,
        message: 'eval() is dangerous - avoid using it',
        severity: 'error' as IssueSeverity,
    },
    {
        id: 'TS006',
        pattern: /debugger\s*;?/g,
        message: 'Debugger statement found - remove before production',
        severity: 'error' as IssueSeverity,
        fix: { description: 'Remove debugger statement', action: 'remove' as const },
    },
    {
        id: 'TS007',
        pattern: /\balert\s*\(/g,
        message: 'alert() found - avoid in production code',
        severity: 'warning' as IssueSeverity,
    },
    {
        id: 'TS008',
        pattern: /password\s*[:=]\s*['"][^'"]+['"]/gi,
        message: 'Hardcoded password detected - use environment variables',
        severity: 'error' as IssueSeverity,
    },
    {
        id: 'TS009',
        pattern: /api[_-]?key\s*[:=]\s*['"][^'"]+['"]/gi,
        message: 'Hardcoded API key detected - use environment variables',
        severity: 'error' as IssueSeverity,
    },
    {
        id: 'TS010',
        pattern: /\!\s*important/g,
        message: 'CSS !important found - may cause specificity issues',
        severity: 'info' as IssueSeverity,
    },
]

// React-specific issues
const REACT_ISSUES = [
    {
        id: 'REACT001',
        pattern: /\bkey={index}\b/g,
        message: 'Using index as key - may cause rendering issues',
        severity: 'warning' as IssueSeverity,
        fix: { description: 'Use a unique identifier as key', action: 'replace' as const },
    },
    {
        id: 'REACT002',
        pattern: /useState\(\s*\[\]\s*\)/g,
        message: 'Empty array initial state - consider adding TypeScript generic',
        severity: 'info' as IssueSeverity,
    },
    {
        id: 'REACT003',
        pattern: /dangerouslySetInnerHTML/g,
        message: 'dangerouslySetInnerHTML used - ensure content is sanitized',
        severity: 'warning' as IssueSeverity,
    },
    {
        id: 'REACT004',
        pattern: /useEffect\(\s*\(\)\s*=>\s*\{[^}]*\}\s*\)/g,
        message: 'useEffect without dependency array - runs on every render',
        severity: 'warning' as IssueSeverity,
        fix: { description: 'Add dependency array', action: 'replace' as const },
    },
]

// Get line number from match position
function getLineNumber(code: string, matchIndex: number): number {
    const beforeMatch = code.substring(0, matchIndex)
    return beforeMatch.split('\n').length
}

// Detect issues in code
export function detectIssues(code: string, filePath: string = 'unknown'): IssueReport {
    const language = detectLanguage(code)
    const issues: CodeIssue[] = []

    // Apply TypeScript/JavaScript issues
    if (['typescript', 'tsx', 'javascript', 'jsx'].includes(language)) {
        TS_ISSUES.forEach(issue => {
            const regex = new RegExp(issue.pattern.source, issue.pattern.flags)
            let match
            while ((match = regex.exec(code)) !== null) {
                issues.push({
                    id: issue.id,
                    severity: issue.severity,
                    message: issue.message,
                    line: getLineNumber(code, match.index),
                    code: match[0],
                    fix: issue.fix,
                })
            }
        })

        // Apply React-specific issues
        if (language === 'tsx' || language === 'jsx') {
            REACT_ISSUES.forEach(issue => {
                const regex = new RegExp(issue.pattern.source, issue.pattern.flags)
                let match
                while ((match = regex.exec(code)) !== null) {
                    issues.push({
                        id: issue.id,
                        severity: issue.severity,
                        message: issue.message,
                        line: getLineNumber(code, match.index),
                        code: match[0],
                        fix: issue.fix,
                    })
                }
            })
        }

        // Check for missing imports
        const usedIdentifiers = findUsedIdentifiers(code)
        const imports = extractImports(code, language)
        const exports = extractExports(code, language)
        const importedNames = new Set(imports.flatMap(i => i.specifiers))
        const exportedNames = new Set(exports.map(e => e.name))
        const declaredNames = findDeclaredIdentifiers(code)
        const allAvailable = new Set([...importedNames, ...exportedNames, ...declaredNames])

        // Common globals/builtins
        const builtins = new Set([
            'console', 'window', 'document', 'fetch', 'Promise', 'Array', 'Object', 'String',
            'Number', 'Boolean', 'Map', 'Set', 'JSON', 'Math', 'Date', 'Error', 'RegExp',
            'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'crypto',
            // React
            'React', 'useState', 'useEffect', 'useCallback', 'useMemo', 'useRef', 'useContext',
            // TypeScript
            'Record', 'Partial', 'Required', 'Pick', 'Omit', 'Exclude', 'Extract',
        ])

        usedIdentifiers.forEach(id => {
            if (!allAvailable.has(id) && !builtins.has(id)) {
                issues.push({
                    id: 'TS011',
                    severity: 'error',
                    message: `'${id}' is used but not defined or imported`,
                    code: id,
                })
            }
        })
    }

    // Calculate score (100 = no issues)
    const errorCount = issues.filter(i => i.severity === 'error').length
    const warningCount = issues.filter(i => i.severity === 'warning').length
    const infoCount = issues.filter(i => i.severity === 'info').length

    const score = Math.max(0, 100 - (errorCount * 20) - (warningCount * 5) - (infoCount * 1))

    return {
        filePath,
        language,
        issues: issues.sort((a, b) => {
            const severityOrder = { error: 0, warning: 1, info: 2 }
            return severityOrder[a.severity] - severityOrder[b.severity]
        }),
        score,
    }
}

// Find identifiers used in code (simplified)
function findUsedIdentifiers(code: string): Set<string> {
    const identifiers = new Set<string>()

    // Find function calls and variable references
    const identifierRegex = /\b([A-Z][a-zA-Z0-9]*)\b(?!\s*:)/g
    let match
    while ((match = identifierRegex.exec(code)) !== null) {
        // Exclude keywords and JSX
        if (!['IF', 'FOR', 'WHILE', 'RETURN', 'CONST', 'LET', 'VAR'].includes(match[1])) {
            identifiers.add(match[1])
        }
    }

    return identifiers
}

// Find declared identifiers (simplified)
function findDeclaredIdentifiers(code: string): Set<string> {
    const identifiers = new Set<string>()

    // const/let/var declarations
    const declRegex = /(?:const|let|var)\s+(\w+)/g
    let match
    while ((match = declRegex.exec(code)) !== null) {
        identifiers.add(match[1])
    }

    // Function declarations
    const funcRegex = /function\s+(\w+)/g
    while ((match = funcRegex.exec(code)) !== null) {
        identifiers.add(match[1])
    }

    // Interface/type declarations
    const typeRegex = /(?:interface|type)\s+(\w+)/g
    while ((match = typeRegex.exec(code)) !== null) {
        identifiers.add(match[1])
    }

    // Function parameters
    const paramRegex = /\(([^)]*)\)/g
    while ((match = paramRegex.exec(code)) !== null) {
        const params = match[1].split(',')
        params.forEach(p => {
            const paramName = p.trim().split(/[:\s=]/)[0].replace(/[{}[\]]/g, '')
            if (paramName && /^[a-zA-Z_]/.test(paramName)) {
                identifiers.add(paramName)
            }
        })
    }

    return identifiers
}

// Generate repair prompt for AI
export function generateRepairPrompt(issue: CodeIssue): string {
    switch (issue.id) {
        case 'TS001':
        case 'TS006':
            return `Remove the ${issue.code} statement on line ${issue.line}`

        case 'TS002':
            return `Replace 'any' with a specific type. Consider what data this variable will hold.`

        case 'TS008':
        case 'TS009':
            return `Move this secret to an environment variable. Use process.env.YOUR_SECRET_NAME`

        case 'REACT001':
            return `Instead of using index as key, use a unique identifier from your data (like 'id').`

        case 'REACT004':
            return `Add a dependency array to useEffect. If no dependencies, use []. Otherwise, list the variables that should trigger re-runs.`

        case 'TS011':
            return `Import '${issue.code}' from the appropriate module or define it locally.`

        default:
            return issue.fix?.description || `Fix: ${issue.message}`
    }
}

// Batch analyze multiple files
export function analyzeProjectIssues(
    files: Map<string, string>
): Map<string, IssueReport> {
    const reports = new Map<string, IssueReport>()

    files.forEach((content, path) => {
        reports.set(path, detectIssues(content, path))
    })

    return reports
}

// Get project health summary
export interface ProjectHealth {
    overallScore: number
    totalIssues: number
    errors: number
    warnings: number
    info: number
    topIssues: { id: string; count: number; message: string }[]
}

export function getProjectHealth(reports: Map<string, IssueReport>): ProjectHealth {
    let totalScore = 0
    let totalIssues = 0
    let errors = 0
    let warnings = 0
    let infoCount = 0
    const issueCounts = new Map<string, { count: number; message: string }>()

    reports.forEach(report => {
        totalScore += report.score
        totalIssues += report.issues.length

        report.issues.forEach(issue => {
            if (issue.severity === 'error') errors++
            else if (issue.severity === 'warning') warnings++
            else infoCount++

            const existing = issueCounts.get(issue.id) || { count: 0, message: issue.message }
            issueCounts.set(issue.id, { count: existing.count + 1, message: issue.message })
        })
    })

    const topIssues = Array.from(issueCounts.entries())
        .map(([id, data]) => ({ id, ...data }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)

    return {
        overallScore: reports.size > 0 ? Math.round(totalScore / reports.size) : 100,
        totalIssues,
        errors,
        warnings,
        info: infoCount,
        topIssues,
    }
}
