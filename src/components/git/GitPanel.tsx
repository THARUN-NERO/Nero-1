import { useState } from 'react'
import { GitBranch, GitCommit, Plus, Minus, Check, RefreshCw, Upload, Download, Eye, EyeOff } from 'lucide-react'

interface GitFile {
    path: string
    status: 'modified' | 'added' | 'deleted' | 'untracked'
    staged: boolean
}

interface GitPanelProps {
    files: GitFile[]
    currentBranch: string
    onStage: (path: string) => void
    onUnstage: (path: string) => void
    onCommit: (message: string) => void
    onPush: () => void
    onPull: () => void
    onRefresh: () => void
}

export default function GitPanel({
    files,
    currentBranch,
    onStage,
    onUnstage,
    onCommit,
    onPush,
    onPull,
    onRefresh
}: GitPanelProps) {
    const [commitMessage, setCommitMessage] = useState('')
    const [showDiff, setShowDiff] = useState<string | null>(null)

    const stagedFiles = files.filter(f => f.staged)
    const unstagedFiles = files.filter(f => !f.staged)

    const handleCommit = () => {
        if (!commitMessage.trim() || stagedFiles.length === 0) return
        onCommit(commitMessage)
        setCommitMessage('')
    }

    const stageAll = () => {
        unstagedFiles.forEach(f => onStage(f.path))
    }

    const unstageAll = () => {
        stagedFiles.forEach(f => onUnstage(f.path))
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'modified': return 'text-yellow-400'
            case 'added': return 'text-green-400'
            case 'deleted': return 'text-red-400'
            case 'untracked': return 'text-gray-400'
            default: return 'text-nero-text-muted'
        }
    }

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'modified': return 'M'
            case 'added': return 'A'
            case 'deleted': return 'D'
            case 'untracked': return '?'
            default: return '•'
        }
    }

    return (
        <div className="h-full flex flex-col bg-nero-sidebar">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-nero-border">
                <div className="flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-purple-400" />
                    <span className="font-medium text-white">Source Control</span>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        onClick={onRefresh}
                        className="p-1.5 hover:bg-nero-border rounded transition-colors"
                        title="Refresh"
                    >
                        <RefreshCw className="w-4 h-4 text-nero-text-muted" />
                    </button>
                </div>
            </div>

            {/* Branch */}
            <div className="flex items-center justify-between px-4 py-2 bg-nero-bg/50">
                <div className="flex items-center gap-2">
                    <GitBranch className="w-3.5 h-3.5 text-nero-text-muted" />
                    <span className="text-sm text-white">{currentBranch}</span>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        onClick={onPull}
                        className="flex items-center gap-1 px-2 py-1 text-xs hover:bg-nero-border rounded transition-colors"
                        title="Pull"
                    >
                        <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                        onClick={onPush}
                        className="flex items-center gap-1 px-2 py-1 text-xs hover:bg-nero-border rounded transition-colors"
                        title="Push"
                    >
                        <Upload className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {/* Commit input */}
            <div className="px-4 py-3 border-b border-nero-border">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={commitMessage}
                        onChange={e => setCommitMessage(e.target.value)}
                        onKeyPress={e => e.key === 'Enter' && handleCommit()}
                        placeholder="Commit message..."
                        className="flex-1 px-3 py-2 bg-nero-bg border border-nero-border rounded text-sm text-white placeholder-nero-text-muted focus:outline-none focus:border-nero-accent"
                    />
                    <button
                        onClick={handleCommit}
                        disabled={!commitMessage.trim() || stagedFiles.length === 0}
                        className="flex items-center gap-1 px-3 py-2 bg-nero-accent hover:bg-nero-accent-hover disabled:opacity-50 text-white text-sm rounded transition-colors"
                    >
                        <Check className="w-4 h-4" />
                    </button>
                </div>
                {stagedFiles.length > 0 && (
                    <div className="mt-2 text-xs text-nero-text-muted">
                        {stagedFiles.length} file{stagedFiles.length > 1 ? 's' : ''} staged
                    </div>
                )}
            </div>

            {/* File lists */}
            <div className="flex-1 overflow-y-auto">
                {/* Staged Files */}
                {stagedFiles.length > 0 && (
                    <div>
                        <div className="flex items-center justify-between px-4 py-2 sticky top-0 bg-nero-sidebar">
                            <span className="text-xs font-medium text-nero-text-muted uppercase">
                                Staged Changes ({stagedFiles.length})
                            </span>
                            <button
                                onClick={unstageAll}
                                className="text-xs text-nero-text-muted hover:text-white"
                            >
                                Unstage All
                            </button>
                        </div>
                        {stagedFiles.map(file => (
                            <FileItem
                                key={file.path}
                                file={file}
                                onToggle={() => onUnstage(file.path)}
                                showDiff={showDiff === file.path}
                                onToggleDiff={() => setShowDiff(showDiff === file.path ? null : file.path)}
                                getStatusColor={getStatusColor}
                                getStatusIcon={getStatusIcon}
                            />
                        ))}
                    </div>
                )}

                {/* Unstaged Files */}
                {unstagedFiles.length > 0 && (
                    <div>
                        <div className="flex items-center justify-between px-4 py-2 sticky top-0 bg-nero-sidebar">
                            <span className="text-xs font-medium text-nero-text-muted uppercase">
                                Changes ({unstagedFiles.length})
                            </span>
                            <button
                                onClick={stageAll}
                                className="text-xs text-nero-text-muted hover:text-white"
                            >
                                Stage All
                            </button>
                        </div>
                        {unstagedFiles.map(file => (
                            <FileItem
                                key={file.path}
                                file={file}
                                onToggle={() => onStage(file.path)}
                                showDiff={showDiff === file.path}
                                onToggleDiff={() => setShowDiff(showDiff === file.path ? null : file.path)}
                                getStatusColor={getStatusColor}
                                getStatusIcon={getStatusIcon}
                            />
                        ))}
                    </div>
                )}

                {/* No changes */}
                {files.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-48 text-nero-text-muted">
                        <GitCommit className="w-8 h-8 mb-2" />
                        <p className="text-sm">No changes detected</p>
                    </div>
                )}
            </div>
        </div>
    )
}

interface FileItemProps {
    file: GitFile
    onToggle: () => void
    showDiff: boolean
    onToggleDiff: () => void
    getStatusColor: (status: string) => string
    getStatusIcon: (status: string) => string
}

function FileItem({ file, onToggle, showDiff, onToggleDiff, getStatusColor, getStatusIcon }: FileItemProps) {
    const fileName = file.path.split('/').pop() || file.path

    return (
        <div>
            <div className="flex items-center gap-2 px-4 py-1.5 hover:bg-nero-border/50 group">
                <button
                    onClick={onToggle}
                    className="p-0.5 hover:bg-nero-border rounded"
                >
                    {file.staged ? (
                        <Minus className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                        <Plus className="w-3.5 h-3.5 text-green-400" />
                    )}
                </button>
                <span className={`w-4 text-xs font-mono ${getStatusColor(file.status)}`}>
                    {getStatusIcon(file.status)}
                </span>
                <span className="flex-1 text-sm text-white truncate" title={file.path}>
                    {fileName}
                </span>
                <button
                    onClick={onToggleDiff}
                    className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-nero-border rounded transition-opacity"
                >
                    {showDiff ? (
                        <EyeOff className="w-3.5 h-3.5 text-nero-text-muted" />
                    ) : (
                        <Eye className="w-3.5 h-3.5 text-nero-text-muted" />
                    )}
                </button>
            </div>
            {showDiff && (
                <div className="mx-4 mb-2 p-2 bg-nero-bg rounded text-xs font-mono">
                    <div className="text-red-400">- Old line</div>
                    <div className="text-green-400">+ New line</div>
                    <div className="text-nero-text-muted mt-1">
                        (Diff preview placeholder)
                    </div>
                </div>
            )}
        </div>
    )
}
