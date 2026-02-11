import { useEffect, useCallback } from 'react'

export interface Shortcut {
    key: string
    ctrl?: boolean
    shift?: boolean
    alt?: boolean
    meta?: boolean
    description: string
    action: () => void
}

// Global shortcuts registry
const shortcuts: Map<string, Shortcut> = new Map()

function getShortcutKey(shortcut: Omit<Shortcut, 'description' | 'action'>): string {
    const parts: string[] = []
    if (shortcut.ctrl || shortcut.meta) parts.push('ctrl')
    if (shortcut.shift) parts.push('shift')
    if (shortcut.alt) parts.push('alt')
    parts.push(shortcut.key.toLowerCase())
    return parts.join('+')
}

function matchesEvent(e: KeyboardEvent, shortcut: Omit<Shortcut, 'description' | 'action'>): boolean {
    const ctrlOrMeta = shortcut.ctrl || shortcut.meta
    const eventCtrlOrMeta = e.ctrlKey || e.metaKey

    return (
        e.key.toLowerCase() === shortcut.key.toLowerCase() &&
        (ctrlOrMeta ? eventCtrlOrMeta : !eventCtrlOrMeta) &&
        (shortcut.shift ? e.shiftKey : !e.shiftKey) &&
        (shortcut.alt ? e.altKey : !e.altKey)
    )
}

// Hook to register shortcuts
export function useKeyboardShortcuts(newShortcuts: Shortcut[]) {
    useEffect(() => {
        // Register shortcuts
        newShortcuts.forEach(shortcut => {
            const key = getShortcutKey(shortcut)
            shortcuts.set(key, shortcut)
        })

        return () => {
            // Cleanup
            newShortcuts.forEach(shortcut => {
                const key = getShortcutKey(shortcut)
                shortcuts.delete(key)
            })
        }
    }, [newShortcuts])
}

// Global keyboard handler
export function initKeyboardShortcuts() {
    if (typeof window === 'undefined') return

    window.addEventListener('keydown', (e) => {
        // Don't trigger shortcuts when typing in inputs
        const target = e.target as HTMLElement
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
            // Allow some shortcuts even in inputs
            if (!e.ctrlKey && !e.metaKey) return
        }

        for (const shortcut of shortcuts.values()) {
            if (matchesEvent(e, shortcut)) {
                e.preventDefault()
                shortcut.action()
                return
            }
        }
    })
}

// Hook for single shortcut
export function useShortcut(
    shortcut: Omit<Shortcut, 'action'>,
    action: () => void,
    deps: React.DependencyList = []
) {
    const callback = useCallback(action, deps)

    useEffect(() => {
        const key = getShortcutKey(shortcut)
        const full: Shortcut = { ...shortcut, action: callback }
        shortcuts.set(key, full)

        return () => {
            shortcuts.delete(key)
        }
    }, [shortcut.key, shortcut.ctrl, shortcut.shift, shortcut.alt, shortcut.meta, callback])
}

// Get all registered shortcuts
export function getAllShortcuts(): Shortcut[] {
    return Array.from(shortcuts.values())
}

// Format shortcut for display
export function formatShortcut(shortcut: Omit<Shortcut, 'description' | 'action'>): string {
    const parts: string[] = []
    if (shortcut.ctrl || shortcut.meta) parts.push('Ctrl')
    if (shortcut.shift) parts.push('Shift')
    if (shortcut.alt) parts.push('Alt')
    parts.push(shortcut.key.toUpperCase())
    return parts.join(' + ')
}

// Default app shortcuts
export const DEFAULT_SHORTCUTS = {
    newFile: { key: 'n', ctrl: true, description: 'New file' },
    save: { key: 's', ctrl: true, description: 'Save file' },
    saveAll: { key: 's', ctrl: true, shift: true, description: 'Save all files' },
    search: { key: 'f', ctrl: true, description: 'Search in files' },
    commandPalette: { key: 'p', ctrl: true, shift: true, description: 'Command palette' },
    closeTab: { key: 'w', ctrl: true, description: 'Close tab' },
    toggleSidebar: { key: 'b', ctrl: true, description: 'Toggle sidebar' },
    undo: { key: 'z', ctrl: true, description: 'Undo' },
    redo: { key: 'y', ctrl: true, description: 'Redo' },
    format: { key: 'f', ctrl: true, shift: true, description: 'Format code' },
    commandPaletteQuick: { key: 'k', ctrl: true, description: 'Command palette' },
}
