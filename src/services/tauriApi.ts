/**
 * Tauri API Services
 * Provides type-safe wrappers around Tauri invoke commands
 */

// Check if we're running in Tauri
export const isTauri = () => {
    return typeof window !== 'undefined' && '__TAURI__' in window
}

// Types matching Rust structs
export interface Project {
    id: string
    name: string
    description: string
    primary_stack: string[]
    created_at: string
    updated_at: string
}

export interface ProjectFile {
    id: string
    project_id: string
    path: string
    content: string
    language: string
    file_type: string
    created_at: string
    updated_at: string
}

export interface ChatMessage {
    role: string
    content: string
    code_block?: CodeBlock
}

export interface CodeBlock {
    language: string
    code: string
    suggested_path?: string
}

export interface ProcessMessageResponse {
    message: ChatMessage
    detected_code: boolean
    suggested_action?: SuggestedAction
}

export interface SuggestedAction {
    action_type: string
    file_path?: string
    message: string
}

export interface CodeAnalysis {
    language: string
    description: string
    detected_imports: string[]
    detected_exports: string[]
    potential_issues: string[]
    suggested_path: string
}

export interface PlacementSuggestion {
    path: string
    confidence: number
    reasoning: string
    alternatives: string[]
}

// Invoke helper with fallback for web
async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
    if (isTauri()) {
        const { invoke: tauriInvoke } = await import('@tauri-apps/api/core')
        return tauriInvoke<T>(cmd, args)
    }

    // Fallback for web/dev mode - return mock data
    console.log(`[Mock] Tauri command: ${cmd}`, args)
    throw new Error(`Tauri not available. Command: ${cmd}`)
}

// Project API
export const projectApi = {
    async create(input: { name: string; description?: string; primary_stack?: string[] }): Promise<Project> {
        return invoke<Project>('create_project', { input })
    },

    async getAll(): Promise<Project[]> {
        return invoke<Project[]>('get_projects')
    },

    async get(id: string): Promise<Project | null> {
        return invoke<Project | null>('get_project', { id })
    },

    async delete(id: string): Promise<void> {
        return invoke<void>('delete_project', { id })
    },
}

// File API
export const fileApi = {
    async add(input: {
        project_id: string
        path: string
        content: string
        language?: string
    }): Promise<ProjectFile> {
        return invoke<ProjectFile>('add_file', { input })
    },

    async getAll(project_id: string): Promise<ProjectFile[]> {
        return invoke<ProjectFile[]>('get_files', { project_id })
    },

    async update(id: string, content: string): Promise<void> {
        return invoke<void>('update_file', { id, content })
    },

    async delete(id: string): Promise<void> {
        return invoke<void>('delete_file', { id })
    },
}

// Chat API
export const chatApi = {
    async processMessage(input: {
        message: string
        project_context?: {
            name: string
            description: string
            primary_stack: string[]
            existing_files: string[]
        }
    }): Promise<ProcessMessageResponse> {
        return invoke<ProcessMessageResponse>('process_message', { input })
    },
}

// Analysis API
export const analysisApi = {
    async analyzeCode(input: {
        code: string
        project_stack?: string[]
    }): Promise<CodeAnalysis> {
        return invoke<CodeAnalysis>('analyze_code', { input })
    },

    async suggestPlacement(input: {
        code: string
        existing_files: string[]
        project_type?: string
    }): Promise<PlacementSuggestion> {
        return invoke<PlacementSuggestion>('suggest_placement', { input })
    },
}
