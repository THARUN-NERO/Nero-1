/**
 * Auto-Save Service
 * Handles automatic saving and crash recovery
 */

const AUTOSAVE_KEY = 'nero-autosave'
const AUTOSAVE_INTERVAL = 30000 // 30 seconds
const MAX_BACKUPS = 10

export interface AutoSaveData {
    files: Map<string, string>
    timestamp: number
    projectName: string
}

interface StoredAutoSave {
    files: Array<[string, string]>
    timestamp: number
    projectName: string
}

let saveTimer: number | null = null
let pendingFiles: Map<string, string> = new Map()
let currentProjectName = 'untitled'

/**
 * Initialize auto-save with current project data
 */
export function initAutoSave(projectName: string, files: Map<string, string>): void {
    currentProjectName = projectName
    pendingFiles = new Map(files)

    // Start auto-save timer
    if (saveTimer) clearInterval(saveTimer)
    saveTimer = window.setInterval(() => {
        saveToStorage()
    }, AUTOSAVE_INTERVAL)

    // Save on page unload
    window.addEventListener('beforeunload', handleBeforeUnload)
}

/**
 * Stop auto-save
 */
export function stopAutoSave(): void {
    if (saveTimer) {
        clearInterval(saveTimer)
        saveTimer = null
    }
    window.removeEventListener('beforeunload', handleBeforeUnload)
}

/**
 * Mark a file as changed (needs saving)
 */
export function markFileChanged(path: string, content: string): void {
    pendingFiles.set(path, content)
}

/**
 * Save current state to localStorage
 */
export function saveToStorage(): void {
    try {
        const data: StoredAutoSave = {
            files: Array.from(pendingFiles.entries()),
            timestamp: Date.now(),
            projectName: currentProjectName
        }

        // Get existing backups
        const backups = getBackups()

        // Add new backup
        backups.unshift(data)

        // Keep only MAX_BACKUPS
        if (backups.length > MAX_BACKUPS) {
            backups.splice(MAX_BACKUPS)
        }

        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(backups))
        console.log(`[AutoSave] Saved ${pendingFiles.size} files`)
    } catch (error) {
        console.error('[AutoSave] Failed to save:', error)
    }
}

/**
 * Get all stored backups
 */
export function getBackups(): StoredAutoSave[] {
    try {
        const stored = localStorage.getItem(AUTOSAVE_KEY)
        if (!stored) return []
        return JSON.parse(stored) as StoredAutoSave[]
    } catch {
        return []
    }
}

/**
 * Check if there's a recovery available
 */
export function hasRecoveryData(): boolean {
    const backups = getBackups()
    return backups.length > 0
}

/**
 * Get the most recent backup
 */
export function getLatestBackup(): AutoSaveData | null {
    const backups = getBackups()
    if (backups.length === 0) return null

    const latest = backups[0]
    return {
        files: new Map(latest.files),
        timestamp: latest.timestamp,
        projectName: latest.projectName
    }
}

/**
 * Recover from a specific backup
 */
export function recoverFromBackup(index: number = 0): AutoSaveData | null {
    const backups = getBackups()
    if (index >= backups.length) return null

    const backup = backups[index]
    return {
        files: new Map(backup.files),
        timestamp: backup.timestamp,
        projectName: backup.projectName
    }
}

/**
 * Clear all backups (after successful save)
 */
export function clearBackups(): void {
    localStorage.removeItem(AUTOSAVE_KEY)
}

/**
 * Get human-readable time since backup
 */
export function getBackupAge(timestamp: number): string {
    const seconds = Math.floor((Date.now() - timestamp) / 1000)

    if (seconds < 60) return 'just now'
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`
    return `${Math.floor(seconds / 86400)} days ago`
}

/**
 * Handle before unload - save state
 */
function handleBeforeUnload(e: BeforeUnloadEvent): void {
    if (pendingFiles.size > 0) {
        saveToStorage()
        // Show warning if there are unsaved changes
        e.preventDefault()
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?'
    }
}

/**
 * Check if file has unsaved changes
 */
export function hasUnsavedChanges(): boolean {
    return pendingFiles.size > 0
}

/**
 * Get list of files with pending changes
 */
export function getPendingFiles(): string[] {
    return Array.from(pendingFiles.keys())
}
