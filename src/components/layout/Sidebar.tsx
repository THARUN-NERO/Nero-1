/**
 * Sidebar — Real File Explorer
 * Reads the workspace directory tree and provides full CRUD operations.
 */

import { useState, useCallback } from 'react'
import {
    ChevronRight,
    ChevronDown,
    File,
    Folder,
    FolderOpen,
    FileCode,
    FileJson,
    FileType,
    Coffee,
    Braces,
    FilePlus,
    FolderPlus,
    Trash2,
    Pencil,
    RefreshCw,
    Loader2,
} from 'lucide-react'
import { useEditorStore } from '../../stores/editorStore'
import { useWorkspaceStore } from '../../stores/workspaceStore'
import { readFileFromDisk, getLanguageFromPath, getFileName, type FsEntry } from '../../services/fileSystemService'

// ─── File icons ─────────────────────────────────────────────────────

function getFileIcon(name: string) {
    const ext = name.split('.').pop()?.toLowerCase() || ''
    switch (ext) {
        case 'ts': case 'tsx': return <FileCode className="w-4 h-4 text-blue-400" />
        case 'js': case 'jsx': return <Coffee className="w-4 h-4 text-yellow-400" />
        case 'json': return <FileJson className="w-4 h-4 text-green-400" />
        case 'css': case 'scss': case 'less': return <Braces className="w-4 h-4 text-pink-400" />
        case 'html': case 'htm': return <FileType className="w-4 h-4 text-orange-400" />
        case 'md': return <File className="w-4 h-4 text-gray-400" />
        case 'rs': return <FileCode className="w-4 h-4 text-orange-500" />
        case 'py': return <FileCode className="w-4 h-4 text-yellow-300" />
        case 'go': return <FileCode className="w-4 h-4 text-cyan-400" />
        case 'toml': case 'yaml': case 'yml': return <FileJson className="w-4 h-4 text-gray-400" />
        case 'svg': case 'png': case 'jpg': case 'jpeg': case 'gif': case 'ico':
            return <File className="w-4 h-4 text-purple-400" />
        default: return <File className="w-4 h-4 text-nero-text-muted" />
    }
}

// ─── Context Menu ───────────────────────────────────────────────────

interface ContextMenuState {
    x: number
    y: number
    entry: FsEntry
}

// ─── Tree Node ──────────────────────────────────────────────────────

interface TreeNodeProps {
    entry: FsEntry
    depth: number
    onFileClick: (entry: FsEntry) => void
    onContextMenu: (e: React.MouseEvent, entry: FsEntry) => void
}

function TreeNode({ entry, depth, onFileClick, onContextMenu }: TreeNodeProps) {
    const { expandedDirs, toggleDir } = useWorkspaceStore()
    const { activeFileId, openFiles } = useEditorStore()

    const isExpanded = expandedDirs.has(entry.path)
    const isActive = openFiles.some(f => f.path === entry.path && f.id === activeFileId)
    const isOpen = openFiles.some(f => f.path === entry.path)

    const handleClick = () => {
        if (entry.is_directory) {
            toggleDir(entry.path)
        } else {
            onFileClick(entry)
        }
    }

    return (
        <div>
            <button
                onClick={handleClick}
                onContextMenu={(e) => onContextMenu(e, entry)}
                className={`flex items-center w-full py-[3px] text-[13px] hover:bg-[#2a2d2e] transition-colors group cursor-pointer border-l-2 ${isActive
                    ? 'bg-[#37373d] text-white border-[#007fd4]'
                    : isOpen
                        ? 'text-[#cccccc] border-transparent'
                        : 'text-[#cccccc] border-transparent'
                    }`}
                style={{ paddingLeft: `${depth * 12 + 10}px` }}
            >
                {/* Expand/collapse arrow for directories */}
                <span className="mr-1 shrink-0 flex items-center justify-center w-4 h-4">
                    {entry.is_directory && (
                        isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5 text-[#cccccc]" />
                        ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-[#cccccc]" />
                        )
                    )}
                </span>

                {/* Icon */}
                <span className="mr-1.5 shrink-0">
                    {entry.is_directory ? (
                        isExpanded ? (
                            <FolderOpen className="w-4 h-4 text-[#dcb67a]" />
                        ) : (
                            <Folder className="w-4 h-4 text-[#dcb67a]" />
                        )
                    ) : (
                        getFileIcon(entry.name)
                    )}
                </span>

                {/* Name */}
                <span className={`truncate leading-none ${isActive ? 'text-white' : 'text-[#cccccc]'}`}>
                    {entry.name}
                </span>

                {/* File Status (Modified/Untracked) - Mock */}
                {/* <span className="ml-auto mr-2 text-[10px] text-[#e2c08d]">•</span> */}
            </button>

            {/* Children */}
            {entry.is_directory && isExpanded && entry.children && (
                <div>
                    {entry.children.map(child => (
                        <TreeNode
                            key={child.path}
                            entry={child}
                            depth={depth + 1}
                            onFileClick={onFileClick}
                            onContextMenu={onContextMenu}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}

// ─── Main Sidebar ───────────────────────────────────────────────────

export default function Sidebar() {
    const { rootPath, fileTree, loading, refreshTree, createFile, createFolder, deleteEntry, renameEntry } = useWorkspaceStore()
    const { openFile } = useEditorStore()

    const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
    const [creatingType, setCreatingType] = useState<'file' | 'folder' | null>(null)
    const [creatingParent, setCreatingParent] = useState<string>('')
    const [creatingName, setCreatingName] = useState('')
    const [renamingPath, setRenamingPath] = useState<string | null>(null)
    const [renameValue, setRenameValue] = useState('')

    // Open file from disk
    const handleFileClick = useCallback(async (entry: FsEntry) => {
        try {
            const content = await readFileFromDisk(entry.path)
            const language = getLanguageFromPath(entry.path)
            openFile({
                name: entry.name,
                path: entry.path,
                content,
                language,
            })
        } catch (err: any) {
            console.error('Failed to read file:', err)
        }
    }, [openFile])

    // Context menu handler
    const handleContextMenu = useCallback((e: React.MouseEvent, entry: FsEntry) => {
        e.preventDefault()
        e.stopPropagation()
        setContextMenu({ x: e.clientX, y: e.clientY, entry })
    }, [])

    const closeContextMenu = useCallback(() => {
        setContextMenu(null)
    }, [])

    // Start creating new file/folder
    const startCreate = useCallback((type: 'file' | 'folder', parentPath: string) => {
        setCreatingType(type)
        setCreatingParent(parentPath)
        setCreatingName('')
        closeContextMenu()
    }, [closeContextMenu])

    // Confirm creation
    const confirmCreate = useCallback(async () => {
        if (!creatingName.trim() || !creatingType) return

        try {
            if (creatingType === 'file') {
                const fullPath = await createFile(creatingParent, creatingName.trim())
                // Auto-open the new file
                openFile({
                    name: creatingName.trim(),
                    path: fullPath,
                    content: '',
                    language: getLanguageFromPath(creatingName.trim()),
                })
            } else {
                await createFolder(creatingParent, creatingName.trim())
            }
        } catch (err: any) {
            console.error('Failed to create:', err)
        }

        setCreatingType(null)
        setCreatingName('')
    }, [creatingName, creatingType, creatingParent, createFile, createFolder, openFile])

    // Delete with confirmation
    const handleDelete = useCallback(async (path: string) => {
        const name = getFileName(path)
        if (confirm(`Delete "${name}"? This cannot be undone.`)) {
            try {
                await deleteEntry(path)
            } catch (err: any) {
                console.error('Failed to delete:', err)
            }
        }
        closeContextMenu()
    }, [deleteEntry, closeContextMenu])

    // Start rename
    const startRename = useCallback((entry: FsEntry) => {
        setRenamingPath(entry.path)
        setRenameValue(entry.name)
        closeContextMenu()
    }, [closeContextMenu])

    // Confirm rename
    const confirmRename = useCallback(async () => {
        if (!renamingPath || !renameValue.trim()) {
            setRenamingPath(null)
            return
        }
        try {
            await renameEntry(renamingPath, renameValue.trim())
        } catch (err: any) {
            console.error('Failed to rename:', err)
        }
        setRenamingPath(null)
    }, [renamingPath, renameValue, renameEntry])

    // ─── Empty State ────────────────────────────────────────
    if (!rootPath) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
                <Folder className="w-12 h-12 text-nero-text-muted mb-3 opacity-40" />
                <p className="text-sm text-nero-text-muted mb-1">No folder open</p>
                <p className="text-xs text-nero-text-muted/60 mb-4">
                    Open a folder to browse files
                </p>
            </div>
        )
    }

    const workspaceName = rootPath.replace(/\\/g, '/').split('/').pop() || rootPath

    return (
        <div className="flex-1 flex flex-col overflow-hidden" onClick={closeContextMenu}>
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-nero-border">
                <span className="text-xs font-semibold text-nero-text-muted uppercase tracking-wider truncate">
                    {workspaceName}
                </span>
                <div className="flex items-center gap-1">
                    <button
                        onClick={() => startCreate('file', rootPath)}
                        className="p-1 rounded hover:bg-nero-border transition-colors"
                        title="New File"
                    >
                        <FilePlus className="w-4 h-4 text-nero-text-muted" />
                    </button>
                    <button
                        onClick={() => startCreate('folder', rootPath)}
                        className="p-1 rounded hover:bg-nero-border transition-colors"
                        title="New Folder"
                    >
                        <FolderPlus className="w-4 h-4 text-nero-text-muted" />
                    </button>
                    <button
                        onClick={refreshTree}
                        disabled={loading}
                        className="p-1 rounded hover:bg-nero-border transition-colors"
                        title="Refresh"
                    >
                        {loading ? (
                            <Loader2 className="w-4 h-4 text-nero-text-muted animate-spin" />
                        ) : (
                            <RefreshCw className="w-4 h-4 text-nero-text-muted" />
                        )}
                    </button>
                </div>
            </div>

            {/* Inline creation input */}
            {creatingType && (
                <div className="px-3 py-1.5 bg-nero-accent/5 border-b border-nero-border">
                    <div className="flex items-center gap-2">
                        {creatingType === 'file' ? (
                            <FilePlus className="w-4 h-4 text-nero-accent shrink-0" />
                        ) : (
                            <FolderPlus className="w-4 h-4 text-yellow-400 shrink-0" />
                        )}
                        <input
                            type="text"
                            autoFocus
                            value={creatingName}
                            onChange={(e) => setCreatingName(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') confirmCreate()
                                if (e.key === 'Escape') { setCreatingType(null); setCreatingName('') }
                            }}
                            onBlur={confirmCreate}
                            placeholder={creatingType === 'file' ? 'filename.ts' : 'folder-name'}
                            className="flex-1 bg-transparent border border-nero-accent/40 rounded px-2 py-0.5 text-sm text-white placeholder-nero-text-muted/50 focus:outline-none focus:border-nero-accent"
                        />
                    </div>
                </div>
            )}

            {/* File Tree */}
            <div className="flex-1 overflow-y-auto py-1">
                {fileTree.map(entry => (
                    <TreeNode
                        key={entry.path}
                        entry={entry}
                        depth={0}
                        onFileClick={handleFileClick}
                        onContextMenu={handleContextMenu}
                    />
                ))}
                {fileTree.length === 0 && !loading && (
                    <div className="p-4 text-center text-xs text-nero-text-muted">
                        Empty directory
                    </div>
                )}
            </div>

            {/* Context Menu */}
            {contextMenu && (
                <div
                    className="fixed z-50 bg-nero-sidebar border border-nero-border rounded-lg shadow-2xl py-1 min-w-[180px]"
                    style={{ left: contextMenu.x, top: contextMenu.y }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {contextMenu.entry.is_directory && (
                        <>
                            <button
                                onClick={() => startCreate('file', contextMenu.entry.path)}
                                className="flex items-center gap-2 w-full px-3 py-1.5 text-sm text-white hover:bg-nero-border/50 transition-colors"
                            >
                                <FilePlus className="w-4 h-4 text-nero-text-muted" />
                                New File
                            </button>
                            <button
                                onClick={() => startCreate('folder', contextMenu.entry.path)}
                                className="flex items-center gap-2 w-full px-3 py-1.5 text-sm text-white hover:bg-nero-border/50 transition-colors"
                            >
                                <FolderPlus className="w-4 h-4 text-nero-text-muted" />
                                New Folder
                            </button>
                            <div className="my-1 border-t border-nero-border" />
                        </>
                    )}
                    <button
                        onClick={() => startRename(contextMenu.entry)}
                        className="flex items-center gap-2 w-full px-3 py-1.5 text-sm text-white hover:bg-nero-border/50 transition-colors"
                    >
                        <Pencil className="w-4 h-4 text-nero-text-muted" />
                        Rename
                    </button>
                    <button
                        onClick={() => handleDelete(contextMenu.entry.path)}
                        className="flex items-center gap-2 w-full px-3 py-1.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                        <Trash2 className="w-4 h-4" />
                        Delete
                    </button>
                </div>
            )}

            {/* Rename overlay */}
            {renamingPath && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setRenamingPath(null)}>
                    <div className="bg-nero-sidebar border border-nero-border rounded-lg p-4 w-80 shadow-2xl" onClick={e => e.stopPropagation()}>
                        <p className="text-sm text-white mb-2 font-medium">Rename</p>
                        <input
                            type="text"
                            autoFocus
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') confirmRename()
                                if (e.key === 'Escape') setRenamingPath(null)
                            }}
                            className="w-full bg-nero-bg border border-nero-border rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:border-nero-accent"
                        />
                        <div className="flex justify-end gap-2 mt-3">
                            <button
                                onClick={() => setRenamingPath(null)}
                                className="px-3 py-1 text-sm text-nero-text-muted hover:text-white transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmRename}
                                className="px-3 py-1 text-sm bg-nero-accent text-white rounded hover:bg-nero-accent-hover transition-colors"
                            >
                                Rename
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
