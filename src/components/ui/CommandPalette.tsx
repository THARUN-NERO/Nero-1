import { useState, useEffect, useRef } from 'react'
import { Command, ArrowRight, CornerDownLeft } from 'lucide-react'
import { useLayoutStore } from '../../stores/layoutStore'
import { useEditorStore } from '../../stores/editorStore'

interface CommandItem {
    id: string
    label: string
    description?: string
    shortcut?: string
    action: () => void
    category?: string
}

export default function CommandPalette() {
    const { commandPaletteVisible, setCommandPaletteVisible, toggleSidebar, togglePanel } = useLayoutStore()
    const { saveFile, activeFileId } = useEditorStore()

    const [query, setQuery] = useState('')
    const [selectedIndex, setSelectedIndex] = useState(0)
    const inputRef = useRef<HTMLInputElement>(null)

    // Close on escape
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setCommandPaletteVisible(false)
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [setCommandPaletteVisible])

    // Focus input when opened
    useEffect(() => {
        if (commandPaletteVisible) {
            setQuery('')
            setSelectedIndex(0)
            setTimeout(() => inputRef.current?.focus(), 50)
        }
    }, [commandPaletteVisible])

    const commands: CommandItem[] = [
        { id: 'new-file', label: 'New File', description: 'Create a new file', shortcut: 'Ctrl+N', action: () => { /* TODO */ } },
        { id: 'open-file', label: 'Open File', description: 'Open a file from disk', shortcut: 'Ctrl+O', action: () => { /* TODO */ } },
        { id: 'save', label: 'Save', description: 'Save current file', shortcut: 'Ctrl+S', action: () => { if (activeFileId) saveFile(activeFileId) } },
        { id: 'toggle-sidebar', label: 'Toggle Sidebar', action: () => toggleSidebar() },
        { id: 'toggle-panel', label: 'Toggle Panel', action: () => togglePanel() },
        { id: 'theme-dark', label: 'Preferences: Color Theme - Dark', category: 'Preferences', action: () => { } },
        { id: 'theme-light', label: 'Preferences: Color Theme - Light', category: 'Preferences', action: () => { } },
    ]

    // Commands List
    const filteredCommands = commands.filter(cmd =>
        cmd.label.toLowerCase().includes(query.toLowerCase()) ||
        cmd.description?.toLowerCase().includes(query.toLowerCase())
    )

    const execute = (cmd: CommandItem) => {
        cmd.action()
        setCommandPaletteVisible(false)
    }

    const handleInputKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            setSelectedIndex(prev => Math.min(prev + 1, filteredCommands.length - 1))
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setSelectedIndex(prev => Math.max(prev - 1, 0))
        } else if (e.key === 'Enter') {
            e.preventDefault()
            if (filteredCommands[selectedIndex]) {
                execute(filteredCommands[selectedIndex])
            }
        }
    }

    if (!commandPaletteVisible) return null

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] bg-black/50" onClick={() => setCommandPaletteVisible(false)}>
            <div
                className="w-[600px] max-w-full bg-[#252526] rounded-lg shadow-2xl border border-[#454545] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-100"
                onClick={e => e.stopPropagation()}
            >
                {/* Input */}
                <div className="flex items-center gap-3 px-3 py-3 border-b border-[#2b2b2b]">
                    <ArrowRight className="w-4 h-4 text-[#cccccc]" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={e => {
                            setQuery(e.target.value)
                            setSelectedIndex(0)
                        }}
                        onKeyDown={handleInputKeyDown}
                        placeholder="Type a command or search..."
                        className="flex-1 bg-transparent border-none outline-none text-white placeholder-[#858585] text-[13px]"
                    />
                </div>

                {/* List */}
                <div className="max-h-[300px] overflow-y-auto py-1">
                    {filteredCommands.length > 0 ? (
                        filteredCommands.map((cmd, index) => (
                            <button
                                key={cmd.id}
                                onClick={() => execute(cmd)}
                                onMouseEnter={() => setSelectedIndex(index)}
                                className={`w-full flex items-center justify-between px-3 py-2 text-left text-[13px] group
                                    ${index === selectedIndex ? 'bg-[#37373d] text-white' : 'text-[#cccccc]'}
                                `}
                            >
                                <div className="flex flex-col gap-0.5">
                                    <span className="flex items-center gap-2">
                                        {cmd.label}
                                        {cmd.category && <span className="opacity-50 text-[11px] ml-2 px-1.5 py-0.5 bg-[#454545] rounded-full">{cmd.category}</span>}
                                    </span>
                                    {cmd.description && <span className="text-[11px] opacity-70">{cmd.description}</span>}
                                </div>
                                {cmd.shortcut && (
                                    <span className="text-[11px] opacity-60 font-mono tracking-wide">{cmd.shortcut}</span>
                                )}
                            </button>
                        ))
                    ) : (
                        <div className="px-4 py-8 text-center text-[#858585] text-sm">
                            No commands found
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-3 py-1 bg-[#1e1e1e] border-t border-[#2b2b2b] flex items-center justify-between text-[11px] text-[#858585]">
                    <span><Command className="w-3 h-3 inline mr-1" />Use arrow keys to navigate</span>
                    <span><CornerDownLeft className="w-3 h-3 inline mr-1" />Enter to select</span>
                </div>
            </div>
        </div>
    )
}
