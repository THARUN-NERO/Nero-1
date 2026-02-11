import { create } from 'zustand'
import { writeFileToDisk } from '../services/fileSystemService'

export interface FileTab {
    id: string
    name: string
    path: string
    content: string
    language: string
    isDirty: boolean
    originalContent: string
}

interface EditorState {
    openFiles: FileTab[]
    activeFileId: string | null

    // Actions
    openFile: (file: Omit<FileTab, 'id' | 'isDirty' | 'originalContent'>) => void
    closeFile: (id: string) => void
    setActiveFile: (id: string) => void
    updateFileContent: (id: string, content: string) => void
    saveFile: (id: string) => void
    saveAllFiles: () => void
    getActiveFile: () => FileTab | null
    isFileOpen: (path: string) => boolean
    hasUnsavedChanges: () => boolean
}

export const useEditorStore = create<EditorState>()((set, get) => ({
    openFiles: [],
    activeFileId: null,

    openFile: (file) => {
        const state = get()

        // Check if file already open
        const existingFile = state.openFiles.find(f => f.path === file.path)
        if (existingFile) {
            set({ activeFileId: existingFile.id })
            return
        }

        // Create new file tab
        const newFile: FileTab = {
            ...file,
            id: crypto.randomUUID(),
            isDirty: false,
            originalContent: file.content,
        }

        set((state) => ({
            openFiles: [...state.openFiles, newFile],
            activeFileId: newFile.id,
        }))
    },

    closeFile: (id) => {
        set((state) => {
            const newFiles = state.openFiles.filter(f => f.id !== id)
            const wasActive = state.activeFileId === id

            return {
                openFiles: newFiles,
                activeFileId: wasActive
                    ? newFiles[newFiles.length - 1]?.id ?? null
                    : state.activeFileId,
            }
        })
    },

    setActiveFile: (id) => {
        set({ activeFileId: id })
    },

    updateFileContent: (id, content) => {
        set((state) => ({
            openFiles: state.openFiles.map(f =>
                f.id === id
                    ? { ...f, content, isDirty: content !== f.originalContent }
                    : f
            ),
        }))
    },

    saveFile: (id) => {
        const file = get().openFiles.find(f => f.id === id)
        if (!file) return

        set((state) => ({
            openFiles: state.openFiles.map(f =>
                f.id === id
                    ? { ...f, isDirty: false, originalContent: f.content }
                    : f
            ),
        }))

        // Persist to disk via Tauri
        writeFileToDisk(file.path, file.content).catch(err => {
            console.error('Failed to save file to disk:', err)
            // Revert dirty state on failure
            set((state) => ({
                openFiles: state.openFiles.map(f =>
                    f.id === id
                        ? { ...f, isDirty: true }
                        : f
                ),
            }))
        })
    },

    saveAllFiles: () => {
        const state = get()
        state.openFiles
            .filter(f => f.isDirty)
            .forEach(f => get().saveFile(f.id))
    },

    getActiveFile: () => {
        const state = get()
        return state.openFiles.find(f => f.id === state.activeFileId) ?? null
    },

    isFileOpen: (path) => {
        return get().openFiles.some(f => f.path === path)
    },

    hasUnsavedChanges: () => {
        return get().openFiles.some(f => f.isDirty)
    },
}))

