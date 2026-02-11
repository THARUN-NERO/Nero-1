/**
 * Error Toast
 * Actionable error notifications with retry/fallback options
 */

import { useState, useEffect } from 'react'
import { AlertCircle, X, RefreshCw, Cloud, Trash2 } from 'lucide-react'

export interface ErrorAction {
    label: string
    icon?: React.ReactNode
    onClick: () => void | Promise<void>
    variant?: 'primary' | 'secondary' | 'danger'
}

interface ErrorToastProps {
    title: string
    message: string
    actions?: ErrorAction[]
    onDismiss?: () => void
    autoDismiss?: boolean
    dismissDelay?: number
}

export default function ErrorToast({
    title,
    message,
    actions = [],
    onDismiss,
    autoDismiss = false,
    dismissDelay = 8000
}: ErrorToastProps) {
    const [visible, setVisible] = useState(true)
    const [loading, setLoading] = useState<number | null>(null)

    useEffect(() => {
        if (autoDismiss && dismissDelay > 0) {
            const timer = setTimeout(() => handleDismiss(), dismissDelay)
            return () => clearTimeout(timer)
        }
    }, [autoDismiss, dismissDelay])

    const handleDismiss = () => {
        setVisible(false)
        setTimeout(() => onDismiss?.(), 200)
    }

    const handleAction = async (action: ErrorAction, index: number) => {
        setLoading(index)
        try {
            await action.onClick()
        } finally {
            setLoading(null)
        }
    }

    if (!visible) return null

    const getButtonClass = (variant: ErrorAction['variant'] = 'secondary') => {
        switch (variant) {
            case 'primary':
                return 'bg-purple-500 text-white hover:bg-purple-400'
            case 'danger':
                return 'bg-red-500/20 text-red-300 hover:bg-red-500/30 border border-red-500/30'
            default:
                return 'bg-nero-bg text-white hover:bg-nero-border'
        }
    }

    return (
        <div className="fixed bottom-4 right-4 z-50 w-[400px] animate-in slide-in-from-right">
            <div className="bg-nero-sidebar border border-red-500/30 rounded-lg shadow-lg overflow-hidden">
                {/* Header */}
                <div className="flex items-start gap-3 p-4 border-b border-nero-border">
                    <div className="p-1.5 bg-red-500/20 rounded">
                        <AlertCircle className="w-4 h-4 text-red-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h4 className="text-white font-medium text-sm">{title}</h4>
                        <p className="text-nero-text-muted text-xs mt-1">{message}</p>
                    </div>
                    <button
                        onClick={handleDismiss}
                        className="text-nero-text-muted hover:text-white p-1"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Actions */}
                {actions.length > 0 && (
                    <div className="flex flex-wrap gap-2 p-3 bg-nero-bg/50">
                        {actions.map((action, i) => (
                            <button
                                key={i}
                                onClick={() => handleAction(action, i)}
                                disabled={loading !== null}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium transition-colors ${getButtonClass(action.variant)} disabled:opacity-50`}
                            >
                                {loading === i ? (
                                    <div className="w-3 h-3 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                                ) : action.icon}
                                {action.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

// Pre-built error types for common scenarios
export function createLowDiskError(
    availableGB: number,
    requiredGB: number,
    onCleanup: () => void,
    onUseSmaller: () => void
): ErrorToastProps {
    return {
        title: 'Low Disk Space',
        message: `Need ${requiredGB}GB for model, only ${availableGB}GB available.`,
        actions: [
            { label: 'Clean Cache', icon: <Trash2 className="w-3 h-3" />, onClick: onCleanup },
            { label: 'Use Smaller Model', onClick: onUseSmaller, variant: 'primary' },
        ],
    }
}

export function createInstallFailError(
    errorMsg: string,
    onRetry: () => void,
    onFallback: () => void
): ErrorToastProps {
    return {
        title: 'Installation Failed',
        message: errorMsg,
        actions: [
            { label: 'Retry', icon: <RefreshCw className="w-3 h-3" />, onClick: onRetry },
            { label: 'Use Cloud API', icon: <Cloud className="w-3 h-3" />, onClick: onFallback, variant: 'primary' },
        ],
    }
}

export function createGatedModelError(
    modelName: string,
    onAddToken: () => void
): ErrorToastProps {
    return {
        title: 'Authentication Required',
        message: `${modelName} requires a Hugging Face token.`,
        actions: [
            { label: 'Add Token', onClick: onAddToken, variant: 'primary' },
        ],
    }
}
