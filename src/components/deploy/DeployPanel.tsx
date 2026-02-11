/**
 * Deploy Panel Component
 * One-click deployment UI using the deployService
 */

import { useState, useMemo } from 'react'
import {
    Rocket,
    Cloud,
    Server,
    Check,
    Copy,
    ExternalLink,
    ChevronDown,
    ChevronRight,
    FileCode,
    Terminal as TerminalIcon
} from 'lucide-react'
import {
    DeployPlatform,
    getDeployInstructions,
    generateDeployConfig,
    generateGitHubWorkflow,
    getRecommendedPlatform,
    PLATFORM_INFO
} from '../../services/deployService'

interface DeployPanelProps {
    isOpen: boolean
    onClose: () => void
    framework?: string
    projectName?: string
}

export default function DeployPanel({
    isOpen,
    onClose,
    framework = 'react',
    projectName = 'nero-project'
}: DeployPanelProps) {
    const [selectedPlatform, setSelectedPlatform] = useState<DeployPlatform>('vercel')
    const [showConfig, setShowConfig] = useState(false)
    const [showWorkflow, setShowWorkflow] = useState(false)
    const [copied, setCopied] = useState<string | null>(null)

    const recommendedPlatform = useMemo(() =>
        getRecommendedPlatform(framework),
        [framework]
    )

    const instructions = useMemo(() =>
        getDeployInstructions(selectedPlatform),
        [selectedPlatform]
    )

    const configFiles = useMemo(() => {
        return generateDeployConfig({
            platform: selectedPlatform,
            projectName,
            framework
        })
    }, [selectedPlatform, framework, projectName])

    const workflow = useMemo(() => {
        return generateGitHubWorkflow({
            platform: selectedPlatform,
            projectName,
            framework
        })
    }, [selectedPlatform, framework, projectName])

    const platforms = Object.entries(PLATFORM_INFO).map(([id, info]) => ({
        id: id as DeployPlatform,
        ...info
    }))

    const copyToClipboard = async (text: string, id: string) => {
        await navigator.clipboard.writeText(text)
        setCopied(id)
        setTimeout(() => setCopied(null), 2000)
    }

    // Get first config file
    const configEntry = Array.from(configFiles.entries())[0]
    const configFilename = configEntry?.[0] || ''
    const configContent = configEntry?.[1] || ''

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-nero-sidebar border border-nero-border rounded-lg w-[700px] max-h-[80vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-nero-border">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-nero-accent/20 rounded-lg">
                            <Rocket className="w-5 h-5 text-nero-accent" />
                        </div>
                        <div>
                            <h2 className="text-white font-semibold">Deploy Your Project</h2>
                            <p className="text-nero-text-muted text-sm">One-click deployment to cloud platforms</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-nero-text-muted hover:text-white transition-colors"
                    >
                        ✕
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4 space-y-6">
                    {/* Platform Selection */}
                    <div>
                        <h3 className="text-white font-medium mb-3">Select Platform</h3>
                        <div className="grid grid-cols-2 gap-3">
                            {platforms.map(platform => (
                                <button
                                    key={platform.id}
                                    onClick={() => setSelectedPlatform(platform.id)}
                                    className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${selectedPlatform === platform.id
                                            ? 'border-nero-accent bg-nero-accent/10'
                                            : 'border-nero-border hover:border-nero-text-muted'
                                        }`}
                                >
                                    <span className="text-2xl">{platform.icon}</span>
                                    <div className="text-left">
                                        <div className="text-white font-medium flex items-center gap-2">
                                            {platform.name}
                                            {platform.id === recommendedPlatform && (
                                                <span className="text-[10px] px-1.5 py-0.5 bg-green-500/20 text-green-400 rounded">
                                                    Recommended
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-nero-text-muted text-xs">{platform.description}</div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Instructions */}
                    {instructions && (
                        <div className="bg-nero-bg rounded-lg p-4">
                            <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                                <Server className="w-4 h-4" />
                                Deployment Instructions
                            </h3>
                            <div
                                className="text-nero-text text-sm prose prose-invert prose-sm max-w-none"
                                style={{ whiteSpace: 'pre-wrap' }}
                            >
                                {instructions}
                            </div>
                            <a
                                href={PLATFORM_INFO[selectedPlatform].url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 mt-4 text-nero-accent hover:underline text-sm"
                            >
                                <ExternalLink className="w-4 h-4" />
                                Visit {PLATFORM_INFO[selectedPlatform].name}
                            </a>
                        </div>
                    )}

                    {/* Generated Config */}
                    {configFilename && (
                        <div className="space-y-2">
                            <button
                                onClick={() => setShowConfig(!showConfig)}
                                className="flex items-center gap-2 text-white font-medium"
                            >
                                {showConfig ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                                <FileCode className="w-4 h-4" />
                                {configFilename}
                            </button>
                            {showConfig && (
                                <div className="relative">
                                    <pre className="bg-nero-bg rounded-lg p-4 text-sm text-nero-text overflow-x-auto max-h-60">
                                        {configContent}
                                    </pre>
                                    <button
                                        onClick={() => copyToClipboard(configContent, 'config')}
                                        className="absolute top-2 right-2 p-2 bg-nero-sidebar rounded hover:bg-nero-border transition-colors"
                                    >
                                        {copied === 'config' ? (
                                            <Check className="w-4 h-4 text-green-400" />
                                        ) : (
                                            <Copy className="w-4 h-4 text-nero-text-muted" />
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* GitHub Workflow */}
                    {workflow && (
                        <div className="space-y-2">
                            <button
                                onClick={() => setShowWorkflow(!showWorkflow)}
                                className="flex items-center gap-2 text-white font-medium"
                            >
                                {showWorkflow ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                                <Cloud className="w-4 h-4" />
                                GitHub Actions Workflow
                            </button>
                            {showWorkflow && (
                                <div className="relative">
                                    <pre className="bg-nero-bg rounded-lg p-4 text-sm text-nero-text overflow-x-auto max-h-60">
                                        {workflow}
                                    </pre>
                                    <button
                                        onClick={() => copyToClipboard(workflow, 'workflow')}
                                        className="absolute top-2 right-2 p-2 bg-nero-sidebar rounded hover:bg-nero-border transition-colors"
                                    >
                                        {copied === 'workflow' ? (
                                            <Check className="w-4 h-4 text-green-400" />
                                        ) : (
                                            <Copy className="w-4 h-4 text-nero-text-muted" />
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* CLI Commands */}
                    <div className="bg-nero-bg rounded-lg p-4">
                        <h3 className="text-white font-medium mb-3 flex items-center gap-2">
                            <TerminalIcon className="w-4 h-4" />
                            Quick Deploy Commands
                        </h3>
                        <div className="space-y-2">
                            {selectedPlatform === 'vercel' && (
                                <CodeBlock code="npx vercel" onCopy={() => copyToClipboard('npx vercel', 'cmd')} copied={copied === 'cmd'} />
                            )}
                            {selectedPlatform === 'netlify' && (
                                <CodeBlock code="npx netlify deploy" onCopy={() => copyToClipboard('npx netlify deploy', 'cmd')} copied={copied === 'cmd'} />
                            )}
                            {selectedPlatform === 'cloudflare' && (
                                <CodeBlock code="npx wrangler pages deploy dist" onCopy={() => copyToClipboard('npx wrangler pages deploy dist', 'cmd')} copied={copied === 'cmd'} />
                            )}
                            {selectedPlatform === 'railway' && (
                                <CodeBlock code="railway up" onCopy={() => copyToClipboard('railway up', 'cmd')} copied={copied === 'cmd'} />
                            )}
                            {selectedPlatform === 'render' && (
                                <p className="text-nero-text-muted text-sm">Connect your GitHub repo at render.com</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 p-4 border-t border-nero-border">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-nero-text-muted hover:text-white transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    )
}

function CodeBlock({ code, onCopy, copied }: { code: string; onCopy: () => void; copied: boolean }) {
    return (
        <div className="flex items-center justify-between bg-nero-sidebar rounded px-3 py-2">
            <code className="text-nero-accent text-sm">{code}</code>
            <button
                onClick={onCopy}
                className="p-1 hover:bg-nero-border rounded transition-colors"
            >
                {copied ? (
                    <Check className="w-4 h-4 text-green-400" />
                ) : (
                    <Copy className="w-4 h-4 text-nero-text-muted" />
                )}
            </button>
        </div>
    )
}
