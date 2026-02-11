/**
 * Error Reporting Service
 * Captures and reports errors with user consent
 */

export interface ErrorReport {
    id: string
    timestamp: number
    type: 'error' | 'warning' | 'crash'
    message: string
    stack?: string
    context?: Record<string, unknown>
    userAgent: string
    appVersion: string
}

// Store errors locally
let errorLog: ErrorReport[] = []
const MAX_ERRORS = 100

/**
 * Initialize error boundary
 */
export function initErrorReporting(): void {
    // Global error handler
    window.onerror = (message, source, lineno, colno, error) => {
        captureError({
            type: 'error',
            message: String(message),
            stack: error?.stack,
            context: { source, lineno, colno }
        })
        return false
    }

    // Unhandled promise rejection
    window.onunhandledrejection = (event) => {
        captureError({
            type: 'error',
            message: event.reason?.message || 'Unhandled promise rejection',
            stack: event.reason?.stack,
            context: { type: 'unhandledrejection' }
        })
    }

    console.log('[ErrorReporting] Initialized')
}

/**
 * Capture an error
 */
export function captureError(options: {
    type: ErrorReport['type']
    message: string
    stack?: string
    context?: Record<string, unknown>
}): string {
    const report: ErrorReport = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        type: options.type,
        message: options.message,
        stack: options.stack,
        context: options.context,
        userAgent: navigator.userAgent,
        appVersion: '1.0.0' // Should come from package.json
    }

    // Add to local log
    errorLog.unshift(report)
    if (errorLog.length > MAX_ERRORS) {
        errorLog.pop()
    }

    // Store in localStorage for persistence
    try {
        localStorage.setItem('nero_error_log', JSON.stringify(errorLog.slice(0, 20)))
    } catch {
        // Ignore storage errors
    }

    console.error(`[Error ${report.id}]`, report.message)

    return report.id
}

/**
 * Get recent errors
 */
export function getRecentErrors(): ErrorReport[] {
    return errorLog
}

/**
 * Load persisted errors
 */
export function loadPersistedErrors(): void {
    try {
        const stored = localStorage.getItem('nero_error_log')
        if (stored) {
            errorLog = JSON.parse(stored)
        }
    } catch {
        // Ignore
    }
}

/**
 * Clear all errors
 */
export function clearErrors(): void {
    errorLog = []
    localStorage.removeItem('nero_error_log')
}

/**
 * Format error for display
 */
export function formatError(report: ErrorReport): string {
    const time = new Date(report.timestamp).toLocaleString()
    return `[${report.type.toUpperCase()}] ${time}
${report.message}
${report.stack || 'No stack trace'}
Context: ${JSON.stringify(report.context || {}, null, 2)}`
}

/**
 * Export errors for bug report
 */
export function exportErrorsForReport(): string {
    const report = {
        timestamp: new Date().toISOString(),
        appVersion: '1.0.0',
        platform: navigator.platform,
        userAgent: navigator.userAgent,
        errors: errorLog.slice(0, 10)
    }

    return JSON.stringify(report, null, 2)
}

/**
 * Create a feedback prompt for the user
 */
export function createFeedbackPrompt(errorId: string): {
    title: string
    body: string
} {
    const error = errorLog.find(e => e.id === errorId)

    return {
        title: `Bug Report: ${error?.message.slice(0, 50) || 'Unknown error'}`,
        body: `## Error Details
${error ? formatError(error) : 'Error not found'}

## Steps to Reproduce
1. 
2. 
3. 

## Expected Behavior


## Actual Behavior


## Additional Context

`
    }
}

/**
 * Check if we should show error dialog (not too frequent)
 */
let lastErrorDialogTime = 0
const ERROR_DIALOG_COOLDOWN = 60000 // 1 minute

export function shouldShowErrorDialog(): boolean {
    const now = Date.now()
    if (now - lastErrorDialogTime < ERROR_DIALOG_COOLDOWN) {
        return false
    }
    lastErrorDialogTime = now
    return true
}
