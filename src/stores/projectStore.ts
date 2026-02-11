import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface FileNode {
    id: string
    name: string
    path: string
    type: 'file' | 'folder'
    language?: string
    content?: string
    children?: FileNode[]
}

interface Project {
    id: string
    name: string
    description: string
    primaryStack: string[]
    files: FileNode[]
    createdAt: Date
    updatedAt: Date
}

interface ProjectState {
    projects: Project[]
    activeProjectId: string | null

    // Actions
    createProject: (name: string, description?: string, stack?: string[]) => Project
    updateProject: (id: string, updates: Partial<Project>) => void
    deleteProject: (id: string) => void
    setActiveProject: (id: string | null) => void
    getActiveProject: () => Project | null

    // File operations
    addFile: (projectId: string, file: Omit<FileNode, 'id'>) => void
    updateFile: (projectId: string, fileId: string, content: string) => void
    deleteFile: (projectId: string, fileId: string) => void
    getFile: (projectId: string, path: string) => FileNode | null
}

export const useProjectStore = create<ProjectState>()(
    persist(
        (set, get) => ({
            projects: [],
            activeProjectId: null,

            createProject: (name, description = '', stack = []) => {
                const project: Project = {
                    id: crypto.randomUUID(),
                    name,
                    description,
                    primaryStack: stack,
                    files: [],
                    createdAt: new Date(),
                    updatedAt: new Date(),
                }

                set((state) => ({
                    projects: [...state.projects, project],
                    activeProjectId: project.id,
                }))

                return project
            },

            updateProject: (id, updates) => {
                set((state) => ({
                    projects: state.projects.map((p) =>
                        p.id === id
                            ? { ...p, ...updates, updatedAt: new Date() }
                            : p
                    ),
                }))
            },

            deleteProject: (id) => {
                set((state) => ({
                    projects: state.projects.filter((p) => p.id !== id),
                    activeProjectId: state.activeProjectId === id ? null : state.activeProjectId,
                }))
            },

            setActiveProject: (id) => {
                set({ activeProjectId: id })
            },

            getActiveProject: () => {
                const state = get()
                return state.projects.find((p) => p.id === state.activeProjectId) || null
            },

            addFile: (projectId, file) => {
                const newFile: FileNode = {
                    ...file,
                    id: crypto.randomUUID(),
                }

                set((state) => ({
                    projects: state.projects.map((p) => {
                        if (p.id !== projectId) return p

                        // Insert file into tree structure
                        const files = insertFile(p.files, newFile)
                        return { ...p, files, updatedAt: new Date() }
                    }),
                }))
            },

            updateFile: (projectId, fileId, content) => {
                set((state) => ({
                    projects: state.projects.map((p) => {
                        if (p.id !== projectId) return p

                        const files = updateFileContent(p.files, fileId, content)
                        return { ...p, files, updatedAt: new Date() }
                    }),
                }))
            },

            deleteFile: (projectId, fileId) => {
                set((state) => ({
                    projects: state.projects.map((p) => {
                        if (p.id !== projectId) return p

                        const files = removeFile(p.files, fileId)
                        return { ...p, files, updatedAt: new Date() }
                    }),
                }))
            },

            getFile: (projectId, path) => {
                const project = get().projects.find((p) => p.id === projectId)
                if (!project) return null
                return findFileByPath(project.files, path)
            },
        }),
        {
            name: 'nero-projects-storage',
        }
    )
)

// Helper functions
function insertFile(files: FileNode[], newFile: FileNode): FileNode[] {
    const pathParts = newFile.path.split('/').filter(Boolean)

    if (pathParts.length === 1) {
        // File at root level
        return [...files, newFile]
    }

    // Need to create folder structure
    const folderName = pathParts[0]
    const existingFolder = files.find(f => f.name === folderName && f.type === 'folder')

    if (existingFolder) {
        return files.map(f => {
            if (f.id === existingFolder.id) {
                const remainingPath = pathParts.slice(1).join('/')
                const updatedFile = { ...newFile, path: remainingPath }
                return {
                    ...f,
                    children: insertFile(f.children || [], updatedFile),
                }
            }
            return f
        })
    }

    // Create new folder
    const folder: FileNode = {
        id: crypto.randomUUID(),
        name: folderName,
        path: folderName,
        type: 'folder',
        children: [],
    }

    const remainingPath = pathParts.slice(1).join('/')
    const updatedFile = { ...newFile, path: remainingPath }
    folder.children = insertFile([], updatedFile)

    return [...files, folder]
}

function updateFileContent(files: FileNode[], fileId: string, content: string): FileNode[] {
    return files.map(f => {
        if (f.id === fileId) {
            return { ...f, content }
        }
        if (f.children) {
            return { ...f, children: updateFileContent(f.children, fileId, content) }
        }
        return f
    })
}

function removeFile(files: FileNode[], fileId: string): FileNode[] {
    return files
        .filter(f => f.id !== fileId)
        .map(f => {
            if (f.children) {
                return { ...f, children: removeFile(f.children, fileId) }
            }
            return f
        })
}

function findFileByPath(files: FileNode[], path: string): FileNode | null {
    for (const file of files) {
        if (file.path === path) return file
        if (file.children) {
            const found = findFileByPath(file.children, path)
            if (found) return found
        }
    }
    return null
}
