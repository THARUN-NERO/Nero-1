import { useState, useMemo } from 'react'
import { Shield, AlertTriangle, Eye, EyeOff, Copy, FileText, CheckCircle, XCircle } from 'lucide-react'
import { scanForSecrets, generateEnvTemplate, sanitizeCode, type SecretMatch } from '../../services/secretScanner'

interface SecurityPanelProps {
    code: string
    filePath?: string
    onSanitize?: (sanitizedCode: string) => void
}

export default function SecurityPanel({ code, onSanitize }: SecurityPanelProps) {
    const [showValues, setShowValues] = useState<Set<string>>(new Set())
    const [copied, setCopied] = useState<string | null>(null)

    const secrets = useMemo(() => scanForSecrets(code), [code])
    const envTemplate = useMemo(() => generateEnvTemplate(secrets), [secrets])

    const toggleShowValue = (id: string) => {
        const newSet = new Set(showValues)
        if (newSet.has(id)) {
            newSet.delete(id)
        } else {
            newSet.add(id)
        }
        setShowValues(newSet)
    }

    const copyToClipboard = async (text: string, id: string) => {
        await navigator.clipboard.writeText(text)
        setCopied(id)
        setTimeout(() => setCopied(null), 2000)
    }

    const handleSanitize = () => {
        const sanitized = sanitizeCode(code, secrets)
        onSanitize?.(sanitized)
    }

    const getSeverityColor = (severity: string) => {
        switch (severity) {
            case 'critical': return 'text-red-500 bg-red-500/10 border-red-500/30'
            case 'high': return 'text-orange-500 bg-orange-500/10 border-orange-500/30'
            case 'medium': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30'
            default: return 'text-blue-500 bg-blue-500/10 border-blue-500/30'
        }
    }

    const getSeverityIcon = (severity: string) => {
        switch (severity) {
            case 'critical':
            case 'high':
                return <XCircle className="w-4 h-4" />
            default:
                return <AlertTriangle className="w-4 h-4" />
        }
    }

    if (secrets.length === 0) {
        return (
            <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                <div className="flex items-center gap-2 text-green-400">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-medium">No secrets detected</span>
                </div>
                <p className="text-sm text-nero-text-muted mt-1">
                    This code appears safe to commit.
                </p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-red-400">
                    <Shield className="w-5 h-5" />
                    <span className="font-medium">
                        {secrets.length} Secret{secrets.length > 1 ? 's' : ''} Detected
                    </span>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => copyToClipboard(envTemplate, 'env')}
                        className="flex items-center gap-1 px-3 py-1.5 text-sm bg-nero-border hover:bg-nero-text-muted/20 rounded transition-colors"
                    >
                        <FileText className="w-3.5 h-3.5" />
                        {copied === 'env' ? 'Copied!' : 'Copy .env'}
                    </button>
                    {onSanitize && (
                        <button
                            onClick={handleSanitize}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-nero-accent hover:bg-nero-accent-hover text-white rounded transition-colors"
                        >
                            <Shield className="w-3.5 h-3.5" />
                            Sanitize Code
                        </button>
                    )}
                </div>
            </div>

            {/* Secrets List */}
            <div className="space-y-2">
                {secrets.map((secret: SecretMatch, idx: number) => (
                    <div
                        key={idx}
                        className={`p-3 rounded-lg border ${getSeverityColor(secret.severity)}`}
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2">
                                {getSeverityIcon(secret.severity)}
                                <div>
                                    <div className="font-medium">{secret.description}</div>
                                    <div className="text-sm opacity-80">
                                        Line {secret.line}, Column {secret.column}
                                    </div>
                                </div>
                            </div>
                            <span className="text-xs px-2 py-0.5 rounded bg-black/20 uppercase">
                                {secret.severity}
                            </span>
                        </div>

                        <div className="mt-2 flex items-center gap-2">
                            <code className="flex-1 px-2 py-1 bg-black/30 rounded text-sm font-mono truncate">
                                {showValues.has(String(idx)) ? secret.value : secret.maskedValue}
                            </code>
                            <button
                                onClick={() => toggleShowValue(String(idx))}
                                className="p-1.5 rounded hover:bg-black/20"
                                title={showValues.has(String(idx)) ? 'Hide' : 'Show'}
                            >
                                {showValues.has(String(idx)) ? (
                                    <EyeOff className="w-4 h-4" />
                                ) : (
                                    <Eye className="w-4 h-4" />
                                )}
                            </button>
                            <button
                                onClick={() => copyToClipboard(secret.value, String(idx))}
                                className="p-1.5 rounded hover:bg-black/20"
                                title="Copy"
                            >
                                {copied === String(idx) ? (
                                    <CheckCircle className="w-4 h-4 text-green-400" />
                                ) : (
                                    <Copy className="w-4 h-4" />
                                )}
                            </button>
                        </div>

                        <div className="mt-2 text-sm opacity-80">
                            💡 {secret.suggestion}
                        </div>
                    </div>
                ))}
            </div>

            {/* .env Template Preview */}
            {envTemplate && (
                <div className="mt-4">
                    <div className="text-sm text-nero-text-muted mb-2">Generated .env template:</div>
                    <pre className="p-3 bg-nero-bg rounded-lg text-sm overflow-x-auto border border-nero-border">
                        <code>{envTemplate}</code>
                    </pre>
                </div>
            )}

            {/* Warning */}
            <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                <div className="flex items-start gap-2 text-yellow-400">
                    <AlertTriangle className="w-4 h-4 mt-0.5" />
                    <div className="text-sm">
                        <strong>Warning:</strong> Never commit secrets to version control.
                        Use environment variables and add <code className="px-1 bg-black/20 rounded">.env</code> to your <code className="px-1 bg-black/20 rounded">.gitignore</code>.
                    </div>
                </div>
            </div>
        </div>
    )
}
