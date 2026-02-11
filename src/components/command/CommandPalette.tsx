import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Command, Search, Settings, FileText, Terminal, Palette, GitBranch, Shield, TestTube, Wand2, Moon, X } from 'lucide-react'

interface CommandItem {
    id: string
    title: string
    description?: string
    shortcut?: string
    icon: React.ReactNode
    category: 'file' | 'edit' | 'view' | 'ai' | 'settings' | 'git' | 'tools'
    action: () => void
}

interface CommandPaletteProps {
    isOpen: boolean
    onClose: () => void
    commands?: CommandItem[]
}

export default function CommandPalette({ isOpen, onClose, commands: externalCommands }: CommandPaletteProps) {
    const [query, setQuery] = useState('')
    const [selectedIndex, setSelectedIndex] = useState(0)
    const inputRef = useRef<HTMLInputElement>(null)
    const listRef = useRef<HTMLDivElement>(null)

    // Default commands - extend with external commands
    const defaultCommands: CommandItem[] = useMemo(() => [
        // File commands
        { id: 'new-file', title: 'New File', shortcut: 'Ctrl+N', icon: <FileText className="w-4 h-4" />, category: 'file', action: () => console.log('new file') },
        { id: 'open-file', title: 'Quick Open File', shortcut: 'Ctrl+P', icon: <Search className="w-4 h-4" />, category: 'file', action: () => console.log('open file') },
        { id: 'save-file', title: 'Save File', shortcut: 'Ctrl+S', icon: <FileText className="w-4 h-4" />, category: 'file', action: () => console.log('save file') },
        { id: 'save-all', title: 'Save All Files', shortcut: 'Ctrl+Shift+S', icon: <FileText className="w-4 h-4" />, category: 'file', action: () => console.log('save all') },

        // View commands
        { id: 'toggle-sidebar', title: 'Toggle Sidebar', shortcut: 'Ctrl+B', icon: <Palette className="w-4 h-4" />, category: 'view', action: () => console.log('toggle sidebar') },
        { id: 'toggle-terminal', title: 'Toggle Terminal', shortcut: 'Ctrl+`', icon: <Terminal className="w-4 h-4" />, category: 'view', action: () => console.log('toggle terminal') },
        { id: 'toggle-theme', title: 'Toggle Dark/Light Theme', icon: <Moon className="w-4 h-4" />, category: 'view', action: () => console.log('toggle theme') },

        // AI commands
        { id: 'ai-chat', title: 'Open AI Chat', shortcut: 'Ctrl+L', icon: <Wand2 className="w-4 h-4" />, category: 'ai', action: () => console.log('ai chat') },
        { id: 'ai-explain', title: 'Explain Selected Code', icon: <Wand2 className="w-4 h-4" />, category: 'ai', action: () => console.log('explain') },
        { id: 'ai-fix', title: 'Fix Code Issues', icon: <Wand2 className="w-4 h-4" />, category: 'ai', action: () => console.log('fix') },
        { id: 'ai-refactor', title: 'Refactor Code', icon: <Wand2 className="w-4 h-4" />, category: 'ai', action: () => console.log('refactor') },
        { id: 'generate-tests', title: 'Generate Tests for File', icon: <TestTube className="w-4 h-4" />, category: 'ai', action: () => console.log('tests') },
        { id: 'repair-prompts', title: 'Generate Repair Prompts', icon: <Wand2 className="w-4 h-4" />, category: 'ai', action: () => console.log('repair') },

        // Git commands
        { id: 'git-commit', title: 'Git: Commit', shortcut: 'Ctrl+Enter', icon: <GitBranch className="w-4 h-4" />, category: 'git', action: () => console.log('commit') },
        { id: 'git-push', title: 'Git: Push', icon: <GitBranch className="w-4 h-4" />, category: 'git', action: () => console.log('push') },
        { id: 'git-pull', title: 'Git: Pull', icon: <GitBranch className="w-4 h-4" />, category: 'git', action: () => console.log('pull') },
        { id: 'git-branch', title: 'Git: Switch Branch', icon: <GitBranch className="w-4 h-4" />, category: 'git', action: () => console.log('branch') },

        // Tools
        { id: 'security-scan', title: 'Scan for Secrets', icon: <Shield className="w-4 h-4" />, category: 'tools', action: () => console.log('scan') },
        { id: 'generate-readme', title: 'Generate README', icon: <FileText className="w-4 h-4" />, category: 'tools', action: () => console.log('readme') },

        // Settings
        { id: 'settings', title: 'Open Settings', shortcut: 'Ctrl+,', icon: <Settings className="w-4 h-4" />, category: 'settings', action: () => console.log('settings') },
        { id: 'ai-settings', title: 'AI Provider Settings', icon: <Settings className="w-4 h-4" />, category: 'settings', action: () => console.log('ai settings') },
    ], [])

    const allCommands = useMemo(() =>
        externalCommands ? [...defaultCommands, ...externalCommands] : defaultCommands
        , [defaultCommands, externalCommands])

    // Fuzzy search
    const filteredCommands = useMemo(() => {
        if (!query.trim()) return allCommands

        const lowerQuery = query.toLowerCase()
        return allCommands.filter(cmd =>
            cmd.title.toLowerCase().includes(lowerQuery) ||
            cmd.category.toLowerCase().includes(lowerQuery) ||
            cmd.description?.toLowerCase().includes(lowerQuery)
        ).slice(0, 15)
    }, [query, allCommands])

    // Reset selection when query changes
    useEffect(() => {
        setSelectedIndex(0)
    }, [query])

    // Focus input when opened
    useEffect(() => {
        if (isOpen) {
            inputRef.current?.focus()
            setQuery('')
            setSelectedIndex(0)
        }
    }, [isOpen])

    // Keyboard navigation
    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault()
                setSelectedIndex(i => Math.min(i + 1, filteredCommands.length - 1))
                break
            case 'ArrowUp':
                e.preventDefault()
                setSelectedIndex(i => Math.max(i - 1, 0))
                break
            case 'Enter':
                e.preventDefault()
                if (filteredCommands[selectedIndex]) {
                    filteredCommands[selectedIndex].action()
                    onClose()
                }
                break
            case 'Escape':
                e.preventDefault()
                onClose()
                break
        }
    }, [filteredCommands, selectedIndex, onClose])

    // Scroll selected item into view
    useEffect(() => {
        const item = listRef.current?.children[selectedIndex] as HTMLElement
        item?.scrollIntoView({ block: 'nearest' })
    }, [selectedIndex])

    // Global keyboard shortcut
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'P') {
                e.preventDefault()
                if (isOpen) onClose()
                else onClose() // This should open it - parent handles toggle
            }
        }
        window.addEventListener('keydown', handler)
        return () => window.removeEventListener('keydown', handler)
    }, [isOpen, onClose])

    if (!isOpen) return null

    const getCategoryColor = (category: string) => {
        const colors: Record<string, string> = {
            file: 'text-blue-400',
            edit: 'text-yellow-400',
            view: 'text-green-400',
            ai: 'text-purple-400',
            settings: 'text-gray-400',
            git: 'text-orange-400',
            tools: 'text-pink-400',
        }
        return colors[category] || 'text-gray-400'
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] bg-black/60"
            onClick={onClose}
        >
            <div
                className="w-full max-w-2xl bg-nero-sidebar rounded-xl border border-nero-border shadow-2xl overflow-hidden"
                onClick={e => e.stopPropagation()}
            >
                {/* Search input */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-nero-border">
                    <Command className="w-5 h-5 text-nero-text-muted" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Type a command or search..."
                        className="flex-1 bg-transparent text-white placeholder-nero-text-muted focus:outline-none"
                    />
                    <button onClick={onClose} className="p-1 hover:bg-nero-border rounded">
                        <X className="w-4 h-4 text-nero-text-muted" />
                    </button>
                </div>

                {/* Commands list */}
                <div ref={listRef} className="max-h-96 overflow-y-auto">
                    {filteredCommands.length === 0 ? (
                        <div className="p-4 text-center text-nero-text-muted">
                            No commands found
                        </div>
                    ) : (
                        filteredCommands.map((cmd, index) => (
                            <button
                                key={cmd.id}
                                onClick={() => { cmd.action(); onClose() }}
                                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${index === selectedIndex
                                    ? 'bg-nero-accent/20 text-white'
                                    : 'text-nero-text hover:bg-nero-border/50'
                                    }`}
                            >
                                <span className={getCategoryColor(cmd.category)}>{cmd.icon}</span>
                                <span className="flex-1">{cmd.title}</span>
                                {cmd.shortcut && (
                                    <kbd className="px-2 py-0.5 text-xs bg-nero-bg rounded border border-nero-border text-nero-text-muted">
                                        {cmd.shortcut}
                                    </kbd>
                                )}
                            </button>
                        ))
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-4 py-2 border-t border-nero-border text-xs text-nero-text-muted">
                    <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1">
                            <kbd className="px-1.5 py-0.5 bg-nero-bg rounded">↑↓</kbd> navigate
                        </span>
                        <span className="flex items-center gap-1">
                            <kbd className="px-1.5 py-0.5 bg-nero-bg rounded">↵</kbd> select
                        </span>
                        <span className="flex items-center gap-1">
                            <kbd className="px-1.5 py-0.5 bg-nero-bg rounded">esc</kbd> close
                        </span>
                    </div>
                    <span>{filteredCommands.length} commands</span>
                </div>
            </div>
        </div>
    )
}
