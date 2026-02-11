/**
 * Workspace Store
 * Manages the currently open workspace/folder, file tree, and expansion state.
 */

import { create } from 'zustand'
import {
    FsEntry,
    readDirectory,
    createFileOnDisk,
    createDirectoryOnDisk,
    deletePath,
    renamePath,
    joinPath,
} from '../services/fileSystemService'

interface WorkspaceState {
    /** Absolute path to the workspace root folder */
    rootPath: string | null
    /** Flat or nested file tree of the workspace */
    fileTree: FsEntry[]
    /** Set of expanded directory paths */
    expandedDirs: Set<string>
    /** Loading state */
    loading: boolean
    /** Error message */
    error: string | null

    // Actions
    openFolder: (path: string) => Promise<void>
    refreshTree: () => Promise<void>
    toggleDir: (path: string) => void
    expandDir: (path: string) => void
    collapseDir: (path: string) => void
    createFile: (parentPath: string, name: string) => Promise<string>
    createFolder: (parentPath: string, name: string) => Promise<void>
    deleteEntry: (path: string) => Promise<void>
    renameEntry: (oldPath: string, newName: string) => Promise<void>
    closeWorkspace: () => void
}

export const useWorkspaceStore = create<WorkspaceState>()((set, get) => ({
    rootPath: null,
    fileTree: [],
    expandedDirs: new Set<string>(),
    loading: false,
    error: null,

    openFolder: async (path: string) => {
        set({ loading: true, error: null })
        try {
            const entries = await readDirectory(path, true)
            set({
                rootPath: path,
                fileTree: entries,
                expandedDirs: new Set<string>([path]),
                loading: false,
            })
        } catch (err: any) {
            set({ error: err?.message || String(err), loading: false })
        }
    },

    refreshTree: async () => {
        const { rootPath, expandedDirs } = get()
        if (!rootPath) return

        set({ loading: true, error: null })
        try {
            const entries = await readDirectory(rootPath, true)
            set({ fileTree: entries, loading: false, expandedDirs: new Set(expandedDirs) })
        } catch (err: any) {
            set({ error: err?.message || String(err), loading: false })
        }
    },

    toggleDir: (path: string) => {
        set(state => {
            const next = new Set(state.expandedDirs)
            if (next.has(path)) {
                next.delete(path)
            } else {
                next.add(path)
            }
            return { expandedDirs: next }
        })
    },

    expandDir: (path: string) => {
        set(state => {
            const next = new Set(state.expandedDirs)
            next.add(path)
            return { expandedDirs: next }
        })
    },

    collapseDir: (path: string) => {
        set(state => {
            const next = new Set(state.expandedDirs)
            next.delete(path)
            return { expandedDirs: next }
        })
    },

    createFile: async (parentPath: string, name: string): Promise<string> => {
        const fullPath = joinPath(parentPath, name)
        await createFileOnDisk(fullPath, '')
        await get().refreshTree()
        return fullPath
    },

    createFolder: async (parentPath: string, name: string) => {
        const fullPath = joinPath(parentPath, name)
        await createDirectoryOnDisk(fullPath)
        get().expandDir(parentPath)
        await get().refreshTree()
    },

    deleteEntry: async (path: string) => {
        await deletePath(path)
        await get().refreshTree()
    },

    renameEntry: async (oldPath: string, newName: string) => {
        const parts = oldPath.replace(/\\/g, '/').split('/')
        parts.pop()
        const newPath = [...parts, newName].join('/')
        await renamePath(oldPath, newPath)
        await get().refreshTree()
    },

    closeWorkspace: () => {
        set({
            rootPath: null,
            fileTree: [],
            expandedDirs: new Set<string>(),
            loading: false,
            error: null,
        })
    },
}))
