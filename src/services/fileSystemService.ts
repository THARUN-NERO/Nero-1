/**
 * File System Service
 * Provides real filesystem access via Tauri commands with web fallbacks.
 */

import { isTauri } from './tauriApi'

// ─── Types ──────────────────────────────────────────────────────────

export interface FsEntry {
    name: string
    path: string
    is_directory: boolean
    size?: number
    modified?: string
    children?: FsEntry[]
}

export interface CommandOutput {
    stdout: string
    stderr: string
    exit_code: number
}

// ─── Invoke helper ──────────────────────────────────────────────────

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
    if (isTauri()) {
        const { invoke: tauriInvoke } = await import('@tauri-apps/api/core')
        return tauriInvoke<T>(cmd, args)
    }
    throw new Error(`Tauri not available. Command: ${cmd}`)
}

// ─── Directory Operations ───────────────────────────────────────────

/**
 * Read directory contents. If recursive=true, returns nested tree (max 4 levels).
 */
export async function readDirectory(path: string, recursive = false): Promise<FsEntry[]> {
    return invoke<FsEntry[]>('read_directory', { path, recursive })
}

// ─── File Read/Write ────────────────────────────────────────────────

/**
 * Read a file from disk. Returns string content.
 * Refuses files >10MB.
 */
export async function readFileFromDisk(path: string): Promise<string> {
    return invoke<string>('read_file_from_disk', { path })
}

/**
 * Write content to a file on disk. Creates parent directories if needed.
 */
export async function writeFileToDisk(path: string, content: string): Promise<void> {
    return invoke<void>('write_file_to_disk', { path, content })
}

// ─── Create ─────────────────────────────────────────────────────────

/**
 * Create a new file on disk. Fails if path already exists.
 */
export async function createFileOnDisk(path: string, content?: string): Promise<void> {
    return invoke<void>('create_file_on_disk', { path, content })
}

/**
 * Create a new directory on disk. Fails if path already exists.
 */
export async function createDirectoryOnDisk(path: string): Promise<void> {
    return invoke<void>('create_directory_on_disk', { path })
}

// ─── Delete / Rename ────────────────────────────────────────────────

/**
 * Delete a file or directory (recursive).
 */
export async function deletePath(path: string): Promise<void> {
    return invoke<void>('delete_path', { path })
}

/**
 * Rename or move a file/directory.
 */
export async function renamePath(oldPath: string, newPath: string): Promise<void> {
    return invoke<void>('rename_path', { oldPath: oldPath, newPath: newPath })
}

// ─── Shell Commands ─────────────────────────────────────────────────

/**
 * Execute a shell command and return stdout/stderr/exit code.
 */
export async function executeShellCommand(command: string, cwd?: string): Promise<CommandOutput> {
    return invoke<CommandOutput>('execute_shell_command', { command, cwd })
}

// ─── Helpers ────────────────────────────────────────────────────────

/**
 * Get the language identifier for a file path (for Monaco editor).
 */
export function getLanguageFromPath(path: string): string {
    const ext = path.split('.').pop()?.toLowerCase() || ''
    const map: Record<string, string> = {
        ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript',
        py: 'python', rs: 'rust', go: 'go', java: 'java',
        cpp: 'cpp', c: 'c', h: 'c',
        rb: 'ruby', php: 'php', swift: 'swift', kt: 'kotlin',
        css: 'css', scss: 'scss', sass: 'scss', less: 'less',
        html: 'html', htm: 'html',
        json: 'json', yaml: 'yaml', yml: 'yaml', toml: 'ini',
        md: 'markdown', markdown: 'markdown',
        sql: 'sql', sh: 'shell', bash: 'shell',
        xml: 'xml', svg: 'xml',
        dockerfile: 'dockerfile',
    }
    return map[ext] || 'plaintext'
}

/**
 * Get a nice file name from a full path.
 */
export function getFileName(path: string): string {
    return path.split(/[/\\]/).pop() || path
}

/**
 * Join path segments (handles both / and \).
 */
export function joinPath(...parts: string[]): string {
    return parts.join('/').replace(/\\/g, '/').replace(/\/+/g, '/')
}

/**
 * Check if running in Tauri (re-export for convenience).
 */
export { isTauri }

/**
 * Open a native folder selection dialog.
 */
export async function openFolderDialog(title = 'Open Folder'): Promise<string | null> {
    if (!isTauri()) return null
    try {
        // Direct invoke to avoid needing @tauri-apps/plugin-dialog package
        const result = await invoke<string | null>('plugin:dialog|open', {
            options: {
                directory: true,
                multiple: false,
                title,
            }
        })
        return result
    } catch (err) {
        console.error('Failed to open dialog:', err)
        return null
    }
}

