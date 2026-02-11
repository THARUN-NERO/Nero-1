import { create } from 'zustand'

interface FileVersion {
    content: string
    timestamp: Date
    message?: string
}

interface FileHistory {
    versions: FileVersion[]
    currentIndex: number
}

interface VersioningState {
    // File history tracking
    history: Map<string, FileHistory>

    // Max versions to keep per file
    maxVersions: number

    // Actions
    recordChange: (path: string, content: string, message?: string) => void
    undo: (path: string) => string | null
    redo: (path: string) => string | null
    canUndo: (path: string) => boolean
    canRedo: (path: string) => boolean
    getVersionCount: (path: string) => number
    clearHistory: (path: string) => void
    clearAllHistory: () => void
}

export const useVersioningStore = create<VersioningState>()((set, get) => ({
    history: new Map(),
    maxVersions: 50,

    recordChange: (path, content, message) => {
        set((state) => {
            const newHistory = new Map(state.history)
            const fileHistory = newHistory.get(path) || { versions: [], currentIndex: -1 }

            // Remove any versions after current index (branching)
            const versions = fileHistory.versions.slice(0, fileHistory.currentIndex + 1)

            // Add new version
            versions.push({
                content,
                timestamp: new Date(),
                message,
            })

            // Trim to max versions
            while (versions.length > state.maxVersions) {
                versions.shift()
            }

            newHistory.set(path, {
                versions,
                currentIndex: versions.length - 1,
            })

            return { history: newHistory }
        })
    },

    undo: (path) => {
        const fileHistory = get().history.get(path)
        if (!fileHistory || fileHistory.currentIndex <= 0) {
            return null
        }

        const newIndex = fileHistory.currentIndex - 1
        set((state) => {
            const newHistory = new Map(state.history)
            newHistory.set(path, {
                ...fileHistory,
                currentIndex: newIndex,
            })
            return { history: newHistory }
        })

        return fileHistory.versions[newIndex].content
    },

    redo: (path) => {
        const fileHistory = get().history.get(path)
        if (!fileHistory || fileHistory.currentIndex >= fileHistory.versions.length - 1) {
            return null
        }

        const newIndex = fileHistory.currentIndex + 1
        set((state) => {
            const newHistory = new Map(state.history)
            newHistory.set(path, {
                ...fileHistory,
                currentIndex: newIndex,
            })
            return { history: newHistory }
        })

        return fileHistory.versions[newIndex].content
    },

    canUndo: (path) => {
        const fileHistory = get().history.get(path)
        return fileHistory ? fileHistory.currentIndex > 0 : false
    },

    canRedo: (path) => {
        const fileHistory = get().history.get(path)
        return fileHistory ? fileHistory.currentIndex < fileHistory.versions.length - 1 : false
    },

    getVersionCount: (path) => {
        const fileHistory = get().history.get(path)
        return fileHistory ? fileHistory.versions.length : 0
    },

    clearHistory: (path) => {
        set((state) => {
            const newHistory = new Map(state.history)
            newHistory.delete(path)
            return { history: newHistory }
        })
    },

    clearAllHistory: () => {
        set({ history: new Map() })
    },
}))
