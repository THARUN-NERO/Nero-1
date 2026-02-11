/**
 * HF Token Modal
 * Secure input for Hugging Face authentication token
 */

import { useState } from 'react'
import { X, Eye, EyeOff, Key, ExternalLink, CheckCircle, AlertCircle } from 'lucide-react'

interface HFTokenModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (token: string) => Promise<boolean>
    modelName?: string
}

export default function HFTokenModal({ isOpen, onClose, onSave, modelName }: HFTokenModalProps) {
    const [token, setToken] = useState('')
    const [showToken, setShowToken] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState(false)

    if (!isOpen) return null

    const handleSave = async () => {
        if (!token.trim()) {
            setError('Token cannot be empty')
            return
        }

        if (!token.startsWith('hf_')) {
            setError('Token should start with "hf_"')
            return
        }

        setSaving(true)
        setError(null)

        try {
            const result = await onSave(token)
            if (result) {
                setSuccess(true)
                setTimeout(() => {
                    onClose()
                    setSuccess(false)
                    setToken('')
                }, 1500)
            } else {
                setError('Failed to save token')
            }
        } catch (e) {
            setError(String(e))
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-nero-sidebar border border-nero-border rounded-lg w-[450px] overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-nero-border">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-amber-500/20 rounded-lg">
                            <Key className="w-4 h-4 text-amber-400" />
                        </div>
                        <div>
                            <h3 className="text-white font-medium">Hugging Face Token</h3>
                            <p className="text-nero-text-muted text-xs">Required for gated models</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-nero-text-muted hover:text-white">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-4 space-y-4">
                    {modelName && (
                        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-200 text-sm">
                            <strong>{modelName}</strong> requires authentication.
                        </div>
                    )}

                    <div>
                        <label className="block text-nero-text-muted text-sm mb-2">
                            Access Token
                        </label>
                        <div className="relative">
                            <input
                                type={showToken ? 'text' : 'password'}
                                value={token}
                                onChange={(e) => setToken(e.target.value)}
                                placeholder="hf_xxxxxxxxxxxxxxxxxxxxx"
                                className="w-full px-3 py-2 pr-10 bg-nero-bg border border-nero-border rounded-lg text-white placeholder-nero-text-muted/50 focus:outline-none focus:border-purple-500"
                                autoComplete="off"
                                spellCheck={false}
                            />
                            <button
                                type="button"
                                onClick={() => setShowToken(!showToken)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-nero-text-muted hover:text-white"
                            >
                                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 text-red-400 text-sm">
                            <AlertCircle className="w-4 h-4" />
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="flex items-center gap-2 text-green-400 text-sm">
                            <CheckCircle className="w-4 h-4" />
                            Token saved securely!
                        </div>
                    )}

                    <a
                        href="https://huggingface.co/settings/tokens"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-purple-400 text-sm hover:text-purple-300"
                    >
                        <ExternalLink className="w-3 h-3" />
                        Get your token from Hugging Face
                    </a>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 p-4 border-t border-nero-border bg-nero-bg/50">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-nero-text-muted hover:text-white transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving || !token.trim()}
                        className="px-4 py-2 bg-purple-500 text-white rounded-lg text-sm font-medium hover:bg-purple-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        {saving ? (
                            <>
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                Saving...
                            </>
                        ) : (
                            'Save Token'
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}
