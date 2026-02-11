import { useState, useMemo } from 'react'
import { Copy, CheckCircle, Wand2, FileCode, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react'
import { CodeIssue, IssueReport } from '../../services/issueDetection'
import { generateRepairPrompt, RepairPrompt, copyPromptToClipboard, PromptContext } from '../../services/repairPromptGenerator'

interface RepairPromptPanelProps {
    report: IssueReport
    fileContent: string
}

export default function RepairPromptPanel({ report, fileContent }: RepairPromptPanelProps) {
    const [expandedIssue, setExpandedIssue] = useState<string | null>(null)
    const [copiedId, setCopiedId] = useState<string | null>(null)
    const [generatedPrompts, setGeneratedPrompts] = useState<Map<string, RepairPrompt>>(new Map())

    const sortedIssues = useMemo(() => {
        const severityOrder = { error: 0, warning: 1, info: 2 }
        return [...report.issues].sort((a, b) =>
            (severityOrder[a.severity] || 3) - (severityOrder[b.severity] || 3)
        )
    }, [report.issues])

    const generatePromptForIssue = (issue: CodeIssue) => {
        const lines = fileContent.split('\n')
        const startLine = Math.max(0, (issue.line || 1) - 5)
        const endLine = Math.min(lines.length, (issue.line || 1) + 5)

        const context: PromptContext = {
            filePath: report.filePath,
            language: report.language,
            surroundingCode: lines.slice(startLine, endLine).join('\n'),
            imports: lines.filter(l => l.match(/^import\s/)).slice(0, 10)
        }

        const prompt = generateRepairPrompt(issue, context)
        setGeneratedPrompts(prev => new Map(prev).set(issue.id, prompt))
        setExpandedIssue(issue.id)
    }

    const handleCopy = async (prompt: RepairPrompt) => {
        const success = await copyPromptToClipboard(prompt.prompt)
        if (success) {
            setCopiedId(prompt.id)
            setTimeout(() => setCopiedId(null), 2000)
        }
    }

    const getSeverityColor = (severity: string) => {
        switch (severity) {
            case 'error': return 'text-red-500 border-red-500/30 bg-red-500/5'
            case 'warning': return 'text-orange-500 border-orange-500/30 bg-orange-500/5'
            default: return 'text-blue-500 border-blue-500/30 bg-blue-500/5'
        }
    }

    if (report.issues.length === 0) {
        return (
            <div className="p-4 text-center text-nero-text-muted">
                <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-400" />
                <p>No issues detected</p>
                <p className="text-sm">Your code is looking good!</p>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-2 bg-nero-bg rounded-lg">
                <div className="flex items-center gap-2">
                    <Wand2 className="w-4 h-4 text-nero-accent" />
                    <span className="font-medium text-white">Repair Prompt Generator</span>
                </div>
                <span className="text-sm text-nero-text-muted">
                    {report.issues.length} issue{report.issues.length > 1 ? 's' : ''} · Score: {report.score}/100
                </span>
            </div>

            {/* Issues List */}
            <div className="space-y-2">
                {sortedIssues.map(issue => {
                    const prompt = generatedPrompts.get(issue.id)
                    const isExpanded = expandedIssue === issue.id

                    return (
                        <div
                            key={issue.id}
                            className={`rounded-lg border ${getSeverityColor(issue.severity)}`}
                        >
                            {/* Issue Header */}
                            <div className="p-3">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-start gap-2">
                                        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                                        <div>
                                            <div className="font-medium text-white">{issue.message}</div>
                                            <div className="flex items-center gap-2 mt-1 text-xs text-nero-text-muted">
                                                <FileCode className="w-3 h-3" />
                                                <span>{report.filePath}{issue.line ? `:${issue.line}` : ''}</span>
                                                <span className="px-1.5 py-0.5 rounded bg-black/20 uppercase">
                                                    {issue.severity}
                                                </span>
                                                <code className="px-1.5 py-0.5 rounded bg-black/20">{issue.id}</code>
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => prompt ? setExpandedIssue(isExpanded ? null : issue.id) : generatePromptForIssue(issue)}
                                        className="shrink-0 flex items-center gap-1 px-3 py-1.5 bg-nero-accent hover:bg-nero-accent-hover text-white text-sm rounded transition-colors"
                                    >
                                        {prompt ? (
                                            <>
                                                {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                                {isExpanded ? 'Hide' : 'Show'} Prompt
                                            </>
                                        ) : (
                                            <>
                                                <Wand2 className="w-3.5 h-3.5" />
                                                Generate Prompt
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Generated Prompt */}
                            {prompt && isExpanded && (
                                <div className="border-t border-current/20 p-3 bg-black/10">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2 text-sm">
                                            <span className="px-2 py-0.5 bg-nero-accent/20 text-nero-accent rounded">
                                                {prompt.estimatedComplexity}
                                            </span>
                                            {prompt.tags.slice(0, 3).map(tag => (
                                                <span key={tag} className="px-2 py-0.5 bg-nero-border rounded text-nero-text-muted">
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                        <button
                                            onClick={() => handleCopy(prompt)}
                                            className="flex items-center gap-1 px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white text-sm rounded transition-colors"
                                        >
                                            {copiedId === prompt.id ? (
                                                <>
                                                    <CheckCircle className="w-3.5 h-3.5" />
                                                    Copied!
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="w-3.5 h-3.5" />
                                                    Copy for LLM
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    <pre className="p-3 bg-nero-bg rounded text-sm overflow-x-auto max-h-64 text-nero-text whitespace-pre-wrap">
                                        {prompt.prompt}
                                    </pre>

                                    <p className="mt-2 text-xs text-nero-text-muted">
                                        💡 Paste this prompt into ChatGPT, Claude, Gemini, or any LLM to get a fix
                                    </p>
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>

            {/* Footer tip */}
            <div className="p-3 bg-nero-bg rounded-lg text-sm text-nero-text-muted">
                <strong>Pro tip:</strong> These prompts include full context, so any LLM can provide accurate fixes.
                Works with ChatGPT, Claude, Gemini, or local models like Ollama!
            </div>
        </div>
    )
}
