// EditorPanel.tsx

import { useState, useCallback } from 'react'
import { FileCode, Check, Save, Copy } from 'lucide-react'
import CodeEditor from './CodeEditor'
import ContextMenu, { type ContextMenuEntry } from '../ui/ContextMenu'
import EditorTabs from './EditorTabs'

interface FileTab {
    id: string
    name: string
    path: string
    content: string
    language: string
    isDirty: boolean
}

interface EditorPanelProps {
    files: FileTab[]
    activeFileId: string | null
    onTabClose: (id: string) => void
    onTabSelect: (id: string) => void
    onFileChange: (id: string, content: string) => void
    onFileSave: (id: string) => void
}

export default function EditorPanel({
    files,
    activeFileId,
    onTabClose,
    onTabSelect,
    onFileChange,
    onFileSave,
}: EditorPanelProps) {
    const [copiedId, setCopiedId] = useState<string | null>(null)
    const [tabContextMenu, setTabContextMenu] = useState<{ x: number; y: number; fileId: string } | null>(null)

    const activeFile = files.find(f => f.id === activeFileId)

    const handleCopy = useCallback(async (file: FileTab) => {
        await navigator.clipboard.writeText(file.content)
        setCopiedId(file.id)
        setTimeout(() => setCopiedId(null), 2000)
    }, [])

    const handleSave = useCallback((e: React.KeyboardEvent, fileId: string) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault()
            onFileSave(fileId)
        }
    }, [onFileSave])

    // Close with unsaved changes warning
    const handleCloseTab = useCallback((fileId: string) => {
        const file = files.find(f => f.id === fileId)
        if (file?.isDirty) {
            const save = confirm(`"${file.name}" has unsaved changes.\n\nDo you want to save before closing?`)
            if (save) {
                onFileSave(fileId)
            }
        }
        onTabClose(fileId)
    }, [files, onTabClose, onFileSave])

    // Tab context menu
    const handleTabContextMenu = useCallback((e: React.MouseEvent, fileId: string) => {
        e.preventDefault()
        setTabContextMenu({ x: e.clientX, y: e.clientY, fileId })
    }, [])

    const closeOtherTabs = useCallback((keepId: string) => {
        files.forEach(f => {
            if (f.id !== keepId) {
                handleCloseTab(f.id)
            }
        })
    }, [files, handleCloseTab])

    const closeAllTabs = useCallback(() => {
        files.forEach(f => handleCloseTab(f.id))
    }, [files, handleCloseTab])

    const closeSavedTabs = useCallback(() => {
        files.filter(f => !f.isDirty).forEach(f => onTabClose(f.id))
    }, [files, onTabClose])

    const getTabContextMenuItems = useCallback((fileId: string): ContextMenuEntry[] => {
        const file = files.find(f => f.id === fileId)
        return [
            { id: 'close', label: 'Close', action: () => handleCloseTab(fileId), shortcut: 'Ctrl+W' },
            { id: 'close-others', label: 'Close Others', action: () => closeOtherTabs(fileId) },
            { id: 'close-all', label: 'Close All', action: () => closeAllTabs(), danger: true },
            { id: 'close-saved', label: 'Close Saved', action: () => closeSavedTabs() },
            { type: 'separator' as const },
            { id: 'save', label: 'Save', action: () => onFileSave(fileId), shortcut: 'Ctrl+S', disabled: !file?.isDirty },
            { id: 'copy-path', label: 'Copy Path', action: () => { if (file) navigator.clipboard.writeText(file.path) } },
        ]
    }, [files, handleCloseTab, closeOtherTabs, closeAllTabs, closeSavedTabs, onFileSave])

    if (files.length === 0) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center bg-nero-bg p-8">
                <FileCode className="w-16 h-16 text-nero-text-muted/30 mb-4" />
                <p className="text-nero-text-muted text-center text-sm">
                    No files open.<br />
                    Open a folder or paste code in the chat.
                </p>
            </div>
        )
    }

    return (
        <div
            className="flex-1 flex flex-col bg-nero-bg"
            onKeyDown={(e) => activeFileId && handleSave(e, activeFileId)}
        >
            {/* Tabs */}
            <EditorTabs
                files={files}
                activeFileId={activeFileId}
                onTabSelect={onTabSelect}
                onTabClose={handleCloseTab}
                onContextMenu={handleTabContextMenu}
            />

            {/* Breadcrumb / File Path */}
            {activeFile && (
                <div className="flex items-center justify-between px-4 py-1 bg-nero-sidebar/50 border-b border-nero-border">
                    <div className="flex items-center gap-1 text-xs text-nero-text-muted overflow-hidden">
                        {activeFile.path.replace(/\\/g, '/').split('/').map((part, i, arr) => (
                            <span key={i} className="flex items-center gap-1 shrink-0">
                                {i > 0 && <span className="text-nero-border">/</span>}
                                <span className={i === arr.length - 1 ? 'text-white' : ''}>
                                    {part}
                                </span>
                            </span>
                        ))}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            onClick={() => handleCopy(activeFile)}
                            className="p-1 hover:bg-nero-border rounded transition-colors"
                            title="Copy code"
                        >
                            {copiedId === activeFile.id ? (
                                <Check className="w-4 h-4 text-green-400" />
                            ) : (
                                <Copy className="w-4 h-4 text-nero-text-muted" />
                            )}
                        </button>
                        <button
                            onClick={() => onFileSave(activeFile.id)}
                            className={`p-1 hover:bg-nero-border rounded transition-colors ${activeFile.isDirty ? 'text-nero-accent' : 'text-nero-text-muted'
                                }`}
                            title="Save (Ctrl+S)"
                        >
                            <Save className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Editor */}
            <div className="flex-1 overflow-hidden">
                {activeFile && (
                    <CodeEditor
                        value={activeFile.content}
                        language={activeFile.language}
                        path={activeFile.path}
                        onChange={(content) => onFileChange(activeFile.id, content)}
                    />
                )}
            </div>

            {/* Tab Context Menu */}
            {tabContextMenu && (
                <ContextMenu
                    x={tabContextMenu.x}
                    y={tabContextMenu.y}
                    items={getTabContextMenuItems(tabContextMenu.fileId)}
                    onClose={() => setTabContextMenu(null)}
                />
            )}
        </div>
    )
}
