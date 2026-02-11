/**
 * Terminal Panel — Real Shell Execution
 * Executes real commands via Tauri when available, with sensible built-in fallbacks.
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { Terminal as TerminalIcon, X, Maximize2, Minimize2, Loader2 } from 'lucide-react'
import { executeShellCommand, isTauri } from '../../services/fileSystemService'
import { useWorkspaceStore } from '../../stores/workspaceStore'

interface TerminalOutput {
    id: string
    type: 'input' | 'output' | 'error' | 'system'
    content: string
    timestamp: Date
}

interface TerminalPanelProps {
    isOpen: boolean
    onClose: () => void
    minimal?: boolean
}

export default function TerminalPanel({ isOpen, onClose, minimal }: TerminalPanelProps) {
    const rootPath = useWorkspaceStore(s => s.rootPath)

    const [output, setOutput] = useState<TerminalOutput[]>([
        {
            id: '1',
            type: 'system',
            content: '🖥️  Nero Terminal v2.0.0 — Real shell execution active',
            timestamp: new Date(),
        },
    ])
    const [input, setInput] = useState('')
    const [isMaximized, setIsMaximized] = useState(false)
    const [isRunning, setIsRunning] = useState(false)
    const [history, setHistory] = useState<string[]>([])
    const [historyIndex, setHistoryIndex] = useState(-1)
    const outputRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)

    // Auto-scroll to bottom
    useEffect(() => {
        if (outputRef.current) {
            outputRef.current.scrollTop = outputRef.current.scrollHeight
        }
    }, [output])

    // Focus input when terminal opens
    useEffect(() => {
        if (isOpen && inputRef.current) {
            setTimeout(() => inputRef.current?.focus(), 100)
        }
    }, [isOpen])

    const addOutput = useCallback((type: TerminalOutput['type'], content: string) => {
        setOutput(prev => [...prev, {
            id: crypto.randomUUID(),
            type,
            content,
            timestamp: new Date(),
        }])
    }, [])

    const executeCommand = useCallback(async (cmd: string) => {
        if (!cmd.trim()) return

        // Add to history
        setHistory(prev => [...prev.filter(h => h !== cmd), cmd])
        setHistoryIndex(-1)

        // Echo input
        const cwd = rootPath || '.'
        const cwdLabel = rootPath ? rootPath.replace(/\\/g, '/').split('/').pop() : '~'
        addOutput('input', `${cwdLabel} $ ${cmd}`)

        const trimmed = cmd.trim()

        // Handle built-in commands (these work without Tauri)
        if (trimmed === 'clear' || trimmed === 'cls') {
            setOutput([])
            return
        }

        if (trimmed === 'help') {
            addOutput('system', `Nero Terminal — Commands run directly in your OS shell.
  
  Built-in:
    clear / cls    Clear the terminal
    help           Show this help
  
  Everything else is executed as a real shell command.
  Examples: dir, ls, npm install, node script.js, cargo build`)
            return
        }

        // Execute real shell command via Tauri
        if (isTauri()) {
            setIsRunning(true)
            try {
                const result = await executeShellCommand(trimmed, cwd)

                if (result.stdout.trim()) {
                    addOutput('output', result.stdout.trimEnd())
                }
                if (result.stderr.trim()) {
                    // Some tools write to stderr for info (e.g., npm warnings)
                    addOutput(result.exit_code === 0 ? 'output' : 'error', result.stderr.trimEnd())
                }
                if (result.exit_code !== 0 && !result.stdout.trim() && !result.stderr.trim()) {
                    addOutput('error', `Process exited with code ${result.exit_code}`)
                }
            } catch (err: any) {
                addOutput('error', `Failed to execute: ${err?.message || String(err)}`)
            } finally {
                setIsRunning(false)
            }
        } else {
            // Web fallback — simulate basic commands
            addOutput('system', '⚠️ Real shell requires Tauri desktop app. Run: cargo tauri dev')
        }
    }, [addOutput, rootPath])

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !isRunning) {
            executeCommand(input)
            setInput('')
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            if (history.length > 0) {
                const newIndex = historyIndex < history.length - 1 ? historyIndex + 1 : historyIndex
                setHistoryIndex(newIndex)
                setInput(history[history.length - 1 - newIndex] || '')
            }
        } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            if (historyIndex > 0) {
                const newIndex = historyIndex - 1
                setHistoryIndex(newIndex)
                setInput(history[history.length - 1 - newIndex] || '')
            } else {
                setHistoryIndex(-1)
                setInput('')
            }
        } else if (e.key === 'c' && e.ctrlKey) {
            // Ctrl+C — cancel visual feedback
            if (isRunning) {
                addOutput('error', '^C')
            }
        }
    }, [input, history, historyIndex, executeCommand, isRunning, addOutput])

    if (!isOpen) return null

    return (
        <div className={`flex flex-col bg-[#1e1e1e] ${minimal ? 'h-full border-none' : `border-t border-nero-border ${isMaximized ? 'fixed inset-0 z-50' : 'h-64'}`
            }`}>
            {/* Header */}
            {!minimal && (
                <div className="flex items-center justify-between px-3 py-1.5 bg-nero-sidebar border-b border-nero-border">
                    <div className="flex items-center gap-2">
                        <TerminalIcon className="w-4 h-4 text-green-400" />
                        <span className="text-sm text-white font-medium">Terminal</span>
                        {rootPath && (
                            <span className="text-xs text-nero-text-muted">
                                — {rootPath.replace(/\\/g, '/').split('/').pop()}
                            </span>
                        )}
                        {isRunning && (
                            <Loader2 className="w-3.5 h-3.5 text-yellow-400 animate-spin" />
                        )}
                    </div>
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => setIsMaximized(!isMaximized)}
                            className="p-1 rounded hover:bg-nero-border"
                        >
                            {isMaximized ? (
                                <Minimize2 className="w-3.5 h-3.5 text-nero-text-muted" />
                            ) : (
                                <Maximize2 className="w-3.5 h-3.5 text-nero-text-muted" />
                            )}
                        </button>
                        <button onClick={onClose} className="p-1 rounded hover:bg-nero-border">
                            <X className="w-3.5 h-3.5 text-nero-text-muted" />
                        </button>
                    </div>
                </div>
            )}

            {/* Output */}
            <div
                ref={outputRef}
                className="flex-1 overflow-y-auto p-3 font-mono text-sm"
                onClick={() => inputRef.current?.focus()}
            >
                {output.map((line) => (
                    <div key={line.id} className={`py-0.5 ${line.type === 'input' ? 'text-green-400' :
                        line.type === 'error' ? 'text-red-400' :
                            line.type === 'system' ? 'text-blue-400' :
                                'text-gray-300'
                        }`}>
                        <pre className="whitespace-pre-wrap break-all">{line.content}</pre>
                    </div>
                ))}
            </div>

            {/* Input */}
            <div className="flex items-center gap-2 px-3 py-2 border-t border-nero-border">
                <span className="text-green-400 font-mono text-sm shrink-0">
                    {isRunning ? (
                        <Loader2 className="w-4 h-4 animate-spin inline" />
                    ) : (
                        '$'
                    )}
                </span>
                <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isRunning}
                    placeholder={isRunning ? 'Running...' : 'Type a command...'}
                    className="flex-1 bg-transparent border-none text-white font-mono text-sm placeholder-gray-600 focus:outline-none disabled:opacity-50"
                />
            </div>
        </div>
    )
}
