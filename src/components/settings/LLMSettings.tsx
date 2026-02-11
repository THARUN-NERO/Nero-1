import { useState, useEffect } from 'react'
import { Settings, Check, Loader2, Server, Key, AlertCircle, HardDrive } from 'lucide-react'
import {
    LLMProvider,
    ProviderConfig,
    getStoredConfig,
    saveConfig,
    testConnection,
    listProviders
} from '../../services/llmProvider'

interface LLMSettingsProps {
    isOpen: boolean
    onClose: () => void
}

const PROVIDER_INFO: Record<LLMProvider, { name: string; icon: any; description: string }> = {
    gemini: { name: 'Google Gemini', icon: '✨', description: 'Fast, capable, generous free tier' },
    openai: { name: 'OpenAI', icon: '🤖', description: 'GPT-4o, industry standard' },
    claude: { name: 'Anthropic Claude', icon: '🧠', description: 'Excellent for code and reasoning' },
    airllm: { name: 'Light Brain (AirLLM)', icon: '⚡', description: 'Internal, private, runs on device' },
    custom: { name: 'Custom / OpenAI', icon: '🔌', description: 'Any OpenAI-compatible endpoint' },
    ollama: { name: 'Ollama', icon: '🦙', description: 'Local Ollama models (llama3, mistral, etc.)' },
}

const MODEL_OPTIONS: Record<LLMProvider, string[]> = {
    gemini: ['gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-1.5-flash'],
    openai: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
    claude: ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'],
    airllm: ['Llama-3-8B-Instruct (Default)'],
    custom: ['local-model', 'gpt-3.5-turbo'], // Fallback options
    ollama: ['llama3', 'mistral', 'codellama', 'phi3'],
}

export default function LLMSettings({ isOpen, onClose }: LLMSettingsProps) {
    const [config, setConfig] = useState<ProviderConfig>(getStoredConfig())
    const [testing, setTesting] = useState(false)
    const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
    const [saved, setSaved] = useState(false)

    // Ensure valid provider is selected (fallback from old config)
    useEffect(() => {
        if (!PROVIDER_INFO[config.provider]) {
            setConfig(prev => ({ ...prev, provider: 'gemini' }))
        }
    }, [])

    const providers = listProviders()

    useEffect(() => {
        if (isOpen) {
            setConfig(getStoredConfig())
            setTestResult(null)
            setSaved(false)
        }
    }, [isOpen])

    if (!isOpen) return null

    const handleProviderChange = (provider: LLMProvider) => {
        setConfig(prev => ({
            ...prev,
            provider,
            model: MODEL_OPTIONS[provider][0],
            // Reset base URL for custom if switching
            baseUrl: provider === 'custom' ? 'http://localhost:1234/v1' : undefined
        }))
        setTestResult(null)
    }

    const handleTest = async () => {
        setTesting(true)
        setTestResult(null)

        const result = await testConnection(config)
        setTestResult(result)
        setTesting(false)
    }

    const handleSave = () => {
        saveConfig(config)
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
            <div
                className="bg-nero-sidebar rounded-xl border border-nero-border w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-nero-border sticky top-0 bg-nero-sidebar z-10">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
                            <Settings className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="text-lg font-medium text-white">AI Provider Settings</h2>
                            <p className="text-xs text-nero-text-muted">Choose your preferred LLM</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-nero-bg rounded-lg transition-colors">
                        <Check className="w-5 h-5 text-nero-text-muted" />
                    </button>
                </div>

                <div className="p-6 space-y-8">
                    {/* Provider Selection Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {providers.map(p => {
                            if (!PROVIDER_INFO[p.provider]) return null
                            return (
                                <button
                                    key={p.provider}
                                    onClick={() => handleProviderChange(p.provider)}
                                    className={`p-3 rounded-lg border text-left transition-all ${config.provider === p.provider
                                        ? 'border-nero-accent bg-nero-accent/10 ring-1 ring-nero-accent'
                                        : 'border-nero-border hover:border-nero-text-muted hover:bg-nero-bg/50'
                                        }`}
                                >
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-xl">{PROVIDER_INFO[p.provider].icon}</span>
                                        <span className="font-medium text-white text-sm">{PROVIDER_INFO[p.provider].name}</span>
                                    </div>
                                    <p className="text-xs text-nero-text-muted line-clamp-2 min-h-[2.5em]">
                                        {PROVIDER_INFO[p.provider].description}
                                    </p>

                                    {p.configured && p.provider !== 'airllm' && p.provider !== 'custom' && (
                                        <div className="flex items-center gap-1 mt-2 text-[10px] text-green-400 font-medium">
                                            <Key className="w-3 h-3" /> Configured
                                        </div>
                                    )}
                                    {p.provider === 'airllm' && (
                                        <div className="flex items-center gap-1 mt-2 text-[10px] text-blue-400 font-medium">
                                            <HardDrive className="w-3 h-3" /> Local
                                        </div>
                                    )}
                                </button>
                            )
                        })}
                    </div>

                    {/* Configuration Form */}
                    <div className="bg-nero-bg/50 rounded-xl p-5 border border-nero-border space-y-5">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="text-xl">{PROVIDER_INFO[config.provider]?.icon}</span>
                            <h3 className="font-medium text-white">Configure {PROVIDER_INFO[config.provider]?.name}</h3>
                        </div>

                        {/* AirLLM Special Case */}
                        {config.provider === 'airllm' ? (
                            <div className="text-sm text-nero-text-muted bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                                <p className="mb-2 text-blue-200 font-medium">Managed Internally</p>
                                <p>AirLLM runs locally on your machine. You can manage models and performance tiers in the <strong className="text-white">Brain Settings</strong> menu.</p>
                                <p className="mt-2 text-xs opacity-70">No API key required.</p>
                            </div>
                        ) : (
                            <>
                                {/* API Key Input */}
                                <div>
                                    <label className="block text-sm font-medium text-nero-text-muted mb-1.5">
                                        API Key {config.provider === 'custom' && '(Optional/Bearer)'}
                                    </label>
                                    <div className="relative">
                                        <Key className="absolute left-3 top-2.5 w-4 h-4 text-nero-text-muted" />
                                        <input
                                            type="password"
                                            value={config.apiKey || ''}
                                            onChange={e => setConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                                            placeholder={`sk-...`}
                                            className="w-full pl-10 pr-4 py-2 bg-nero-sidebar border border-nero-border rounded-lg text-white placeholder-nero-text-muted/50 focus:outline-none focus:border-nero-accent transition-colors"
                                        />
                                    </div>
                                    {config.provider !== 'custom' && (
                                        <p className="text-xs text-nero-text-muted mt-1.5">
                                            Leave empty to use <code className="px-1 py-0.5 bg-nero-sidebar rounded border border-nero-border text-[10px]">VITE_{config.provider.toUpperCase()}_API_KEY</code> env var
                                        </p>
                                    )}
                                </div>

                                {/* Custom Endpoint Config */}
                                {config.provider === 'custom' && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-nero-text-muted mb-1.5">Base URL</label>
                                            <div className="relative">
                                                <Server className="absolute left-3 top-2.5 w-4 h-4 text-nero-text-muted" />
                                                <input
                                                    type="text"
                                                    value={config.baseUrl || ''}
                                                    onChange={e => setConfig(prev => ({ ...prev, baseUrl: e.target.value }))}
                                                    placeholder="http://localhost:1234/v1"
                                                    className="w-full pl-10 pr-4 py-2 bg-nero-sidebar border border-nero-border rounded-lg text-white placeholder-nero-text-muted/50 focus:outline-none focus:border-nero-accent"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-nero-text-muted mb-1.5">Model Name</label>
                                            <input
                                                type="text"
                                                value={config.model || ''}
                                                onChange={e => setConfig(prev => ({ ...prev, model: e.target.value }))}
                                                placeholder="e.g., local-model"
                                                className="w-full px-4 py-2 bg-nero-sidebar border border-nero-border rounded-lg text-white placeholder-nero-text-muted/50 focus:outline-none focus:border-nero-accent"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Standard Model Select */}
                                {config.provider !== 'custom' && (
                                    <div>
                                        <label className="block text-sm font-medium text-nero-text-muted mb-1.5">Model</label>
                                        <div className="relative">
                                            <select
                                                value={config.model || MODEL_OPTIONS[config.provider][0]}
                                                onChange={e => setConfig(prev => ({ ...prev, model: e.target.value }))}
                                                className="w-full pl-4 pr-10 py-2 bg-nero-sidebar border border-nero-border rounded-lg text-white focus:outline-none focus:border-nero-accent appearance-none cursor-pointer"
                                            >
                                                {MODEL_OPTIONS[config.provider].map(model => (
                                                    <option key={model} value={model}>{model}</option>
                                                ))}
                                            </select>
                                            <div className="absolute right-3 top-3 pointer-events-none">
                                                <svg className="w-4 h-4 text-nero-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {/* Test Result Area */}
                    {testResult && (
                        <div className={`p-4 rounded-lg flex items-start gap-3 ${testResult.success
                            ? 'bg-green-500/10 border border-green-500/20 text-green-400'
                            : 'bg-red-500/10 border border-red-500/20 text-red-400'
                            }`}>
                            {testResult.success ? (
                                <Check className="w-5 h-5 shrink-0 mt-0.5" />
                            ) : (
                                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                            )}
                            <div className="text-sm">
                                <p className="font-medium">{testResult.success ? 'Connection Successful' : 'Connection Failed'}</p>
                                <p className="opacity-90 mt-1">{testResult.message}</p>
                            </div>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-3 pt-4 border-t border-nero-border">
                        <button
                            onClick={handleTest}
                            disabled={testing}
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-nero-sidebar border border-nero-border hover:bg-nero-bg hover:border-nero-text-muted text-white rounded-lg transition-colors disabled:opacity-50"
                        >
                            {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Server className="w-4 h-4" />}
                            Test Connection
                        </button>
                        <button
                            onClick={handleSave}
                            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-nero-accent hover:bg-nero-accent-hover text-white rounded-lg shadow-lg hover:shadow-nero-accent/25 transition-all"
                        >
                            {saved ? <Check className="w-4 h-4" /> : null}
                            {saved ? 'Saved Successfully' : 'Save Changes'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
