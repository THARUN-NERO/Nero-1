/**
 * Reusable Context Menu Component
 * Renders a right-click dropdown at mouse position with configurable items.
 */

import { useEffect, useRef, useCallback } from 'react'

export interface ContextMenuItem {
    id: string
    label: string
    icon?: React.ReactNode
    shortcut?: string
    action: () => void
    danger?: boolean
    disabled?: boolean
}

export interface ContextMenuSeparator {
    type: 'separator'
}

export type ContextMenuEntry = ContextMenuItem | ContextMenuSeparator

interface ContextMenuProps {
    x: number
    y: number
    items: ContextMenuEntry[]
    onClose: () => void
}

function isSeparator(entry: ContextMenuEntry): entry is ContextMenuSeparator {
    return 'type' in entry && entry.type === 'separator'
}

export default function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
    const menuRef = useRef<HTMLDivElement>(null)

    // Close on click outside or Escape
    const handleClickOutside = useCallback((e: MouseEvent) => {
        if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
            onClose()
        }
    }, [onClose])

    const handleKeyDown = useCallback((e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose()
    }, [onClose])

    useEffect(() => {
        document.addEventListener('mousedown', handleClickOutside)
        document.addEventListener('keydown', handleKeyDown)
        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [handleClickOutside, handleKeyDown])

    // Adjust position so menu doesn't go off-screen
    const adjustedX = Math.min(x, window.innerWidth - 200)
    const adjustedY = Math.min(y, window.innerHeight - items.length * 36 - 20)

    return (
        <div
            ref={menuRef}
            className="fixed z-[100] bg-nero-sidebar border border-nero-border rounded-lg shadow-2xl py-1 min-w-[180px] animate-in fade-in zoom-in-95 duration-100"
            style={{ left: adjustedX, top: adjustedY }}
        >
            {items.map((entry, idx) => {
                if (isSeparator(entry)) {
                    return <div key={`sep-${idx}`} className="my-1 border-t border-nero-border" />
                }

                return (
                    <button
                        key={entry.id}
                        onClick={() => {
                            if (!entry.disabled) {
                                entry.action()
                                onClose()
                            }
                        }}
                        disabled={entry.disabled}
                        className={`flex items-center justify-between w-full px-3 py-1.5 text-sm transition-colors ${entry.disabled
                                ? 'text-nero-text-muted/40 cursor-not-allowed'
                                : entry.danger
                                    ? 'text-red-400 hover:bg-red-500/10'
                                    : 'text-white hover:bg-nero-border/50'
                            }`}
                    >
                        <div className="flex items-center gap-2">
                            {entry.icon && <span className="w-4 h-4 flex items-center justify-center">{entry.icon}</span>}
                            <span>{entry.label}</span>
                        </div>
                        {entry.shortcut && (
                            <span className="text-xs text-nero-text-muted/60 ml-4">{entry.shortcut}</span>
                        )}
                    </button>
                )
            })}
        </div>
    )
}
