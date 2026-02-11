import { AlertTriangle, AlertCircle, Info, CheckCircle, FileWarning, Package } from 'lucide-react'
import { useProjectAnalysisStore } from '../../stores/analysisStore'
import type { CodeIssue, IssueSeverity } from '../../services/issueDetection'

function SeverityIcon({ severity }: { severity: IssueSeverity }) {
    switch (severity) {
        case 'error':
            return <AlertCircle className="w-4 h-4 text-red-500" />
        case 'warning':
            return <AlertTriangle className="w-4 h-4 text-yellow-500" />
        case 'info':
            return <Info className="w-4 h-4 text-blue-400" />
    }
}

function HealthScore({ score }: { score: number }) {
    let color = 'text-green-400'
    let bg = 'bg-green-500/20'

    if (score < 50) {
        color = 'text-red-400'
        bg = 'bg-red-500/20'
    } else if (score < 80) {
        color = 'text-yellow-400'
        bg = 'bg-yellow-500/20'
    }

    return (
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${bg}`}>
            <CheckCircle className={`w-4 h-4 ${color}`} />
            <span className={`text-sm font-medium ${color}`}>{score}%</span>
        </div>
    )
}

function IssueItem({ issue, filePath }: { issue: CodeIssue; filePath: string }) {
    return (
        <div className="flex items-start gap-3 p-3 bg-nero-bg rounded-lg border border-nero-border hover:border-nero-accent/50 transition-colors">
            <SeverityIcon severity={issue.severity} />
            <div className="flex-1 min-w-0">
                <p className="text-sm text-nero-text">{issue.message}</p>
                <div className="flex items-center gap-3 mt-1.5 text-xs text-nero-text-muted">
                    <span className="font-mono">{filePath.split('/').pop()}</span>
                    {issue.line && <span>Line {issue.line}</span>}
                    <span className="px-1.5 py-0.5 bg-nero-sidebar rounded">{issue.id}</span>
                </div>
            </div>
        </div>
    )
}

export default function IssuesPanel() {
    const { projectHealth, issueReports, dependencyReport } = useProjectAnalysisStore()

    if (!projectHealth) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                <FileWarning className="w-12 h-12 text-nero-text-muted mb-4" />
                <p className="text-nero-text-muted text-sm">
                    No files to analyze yet.
                </p>
                <p className="text-nero-text-muted text-xs mt-1">
                    Add code through the chat to see analysis
                </p>
            </div>
        )
    }

    // Collect all issues
    const allIssues: { issue: CodeIssue; filePath: string }[] = []
    issueReports.forEach((report, path) => {
        report.issues.forEach(issue => {
            allIssues.push({ issue, filePath: path })
        })
    })

    return (
        <div className="flex flex-col h-full overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-nero-border">
                <h3 className="text-sm font-medium text-white">Project Health</h3>
                <HealthScore score={projectHealth.overallScore} />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 p-4 border-b border-nero-border">
                <div className="text-center">
                    <div className="text-lg font-semibold text-red-400">{projectHealth.errors}</div>
                    <div className="text-xs text-nero-text-muted">Errors</div>
                </div>
                <div className="text-center">
                    <div className="text-lg font-semibold text-yellow-400">{projectHealth.warnings}</div>
                    <div className="text-xs text-nero-text-muted">Warnings</div>
                </div>
                <div className="text-center">
                    <div className="text-lg font-semibold text-blue-400">{projectHealth.info}</div>
                    <div className="text-xs text-nero-text-muted">Info</div>
                </div>
            </div>

            {/* Dependencies */}
            {dependencyReport && dependencyReport.npmPackages.length > 0 && (
                <div className="px-4 py-3 border-b border-nero-border">
                    <div className="flex items-center gap-2 mb-2">
                        <Package className="w-4 h-4 text-nero-accent" />
                        <span className="text-xs font-medium text-nero-text-muted">NPM Packages</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {dependencyReport.npmPackages.slice(0, 10).map(pkg => (
                            <span
                                key={pkg}
                                className="px-2 py-0.5 text-xs bg-nero-sidebar rounded border border-nero-border text-nero-text"
                            >
                                {pkg}
                            </span>
                        ))}
                        {dependencyReport.npmPackages.length > 10 && (
                            <span className="px-2 py-0.5 text-xs text-nero-text-muted">
                                +{dependencyReport.npmPackages.length - 10} more
                            </span>
                        )}
                    </div>
                </div>
            )}

            {/* Issues List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {allIssues.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-32 text-center">
                        <CheckCircle className="w-8 h-8 text-green-400 mb-2" />
                        <p className="text-sm text-nero-text">No issues detected!</p>
                        <p className="text-xs text-nero-text-muted">Your code looks clean</p>
                    </div>
                ) : (
                    allIssues.map((item, index) => (
                        <IssueItem
                            key={`${item.filePath}-${item.issue.id}-${index}`}
                            issue={item.issue}
                            filePath={item.filePath}
                        />
                    ))
                )}
            </div>

            {/* Missing Dependencies */}
            {dependencyReport && dependencyReport.missingDependencies.length > 0 && (
                <div className="p-4 border-t border-nero-border">
                    <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-4 h-4 text-yellow-500" />
                        <span className="text-xs font-medium text-yellow-500">Missing Imports</span>
                    </div>
                    <div className="space-y-1.5">
                        {dependencyReport.missingDependencies.slice(0, 3).map((dep, idx) => (
                            <div key={idx} className="text-xs text-nero-text-muted">
                                <span className="font-mono">{dep.file.split('/').pop()}</span>
                                <span className="mx-1">→</span>
                                <span className="text-red-400">{dep.missing.join(', ')}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
