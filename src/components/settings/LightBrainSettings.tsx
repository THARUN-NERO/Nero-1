/**
 * Light Brain Settings
 * UI for configuring local LLM (AirLLM) mode
 */

import { useState, useEffect } from 'react'
import {
    Brain,
    Cpu,
    HardDrive,
    Zap,
    Download,
    CheckCircle,
    AlertCircle,
    Loader2,
    ChevronDown,
    Info
} from 'lucide-react'
import { useAirLLMStore, ModelTier } from '../../stores/airllmStore'
import {
    checkAirLLMStatus,
    setupAirLLM,
    getHardwareInfo,
    listModels,
    estimateInferenceTime
} from '../../services/airllmService'

interface LightBrainSettingsProps {
    isOpen: boolean
    onClose: () => void
}

const MODEL_TIERS: Record<ModelTier, { name: string; desc: string; icon: string }> = {
    tiny: { name: 'Tiny (1-2B)', desc: 'Fast, basic quality', icon: '🐣' },
    small: { name: 'Small (2-3B)', desc: 'Good balance', icon: '🐤' },
    medium: { name: 'Medium (7B)', desc: 'High quality', icon: '🐔' },
    large: { name: 'Large (70B)', desc: 'Best quality, slow', icon: '🦅' },
}

export default function LightBrainSettings({ isOpen, onClose }: LightBrainSettingsProps) {
    const [loading, setLoading] = useState(true)
    const [showAdvanced, setShowAdvanced] = useState(false)

    const {
        enabled,
        setEnabled,
        modelTier,
        setModelTier,
        compression,
        setCompression,
        autoFallback,
        setAutoFallback,
        installed,
        installing,
        installProgress,
        hardwareInfo,
    } = useAirLLMStore()

    // Check status on mount
    useEffect(() => {
        if (isOpen) {
            loadStatus()
        }
    }, [isOpen])

    const loadStatus = async () => {
        setLoading(true)
        await Promise.all([
            checkAirLLMStatus(),
            getHardwareInfo(),
            listModels(),
        ])
        setLoading(false)
    }

    const handleInstall = async () => {
        await setupAirLLM()
        await loadStatus()
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-nero-sidebar border border-nero-border rounded-lg w-[550px] max-h-[85vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-nero-border">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-lg">
                            <Brain className="w-5 h-5 text-purple-400" />
                        </div>
                        <div>
                            <h2 className="text-white font-semibold">Light Brain Mode</h2>
                            <p className="text-nero-text-muted text-sm">Run LLMs locally, no API needed</p>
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
                <div className="flex-1 overflow-y-auto p-4 space-y-5">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
                        </div>
                    ) : (
                        <>
                            {/* Enable Toggle */}
                            <div className="flex items-center justify-between p-4 bg-nero-bg rounded-lg">
                                <div className="flex items-center gap-3">
                                    <Zap className={`w-5 h-5 ${enabled ? 'text-yellow-400' : 'text-nero-text-muted'}`} />
                                    <div>
                                        <div className="text-white font-medium">Enable Light Brain</div>
                                        <div className="text-nero-text-muted text-sm">
                                            Use local LLM for code curation
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setEnabled(!enabled)}
                                    disabled={!installed}
                                    className={`relative w-12 h-6 rounded-full transition-colors ${enabled && installed
                                        ? 'bg-purple-500'
                                        : 'bg-nero-border'
                                        } ${!installed ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                                >
                                    <div
                                        className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${enabled && installed ? 'translate-x-6' : ''
                                            }`}
                                    />
                                </button>
                            </div>

                            {/* Installation Status */}
                            {!installed && (
                                <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                                    <div className="flex items-start gap-3">
                                        <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                                        <div className="flex-1">
                                            <div className="text-amber-200 font-medium">Setup Required</div>
                                            <p className="text-amber-200/70 text-sm mt-1">
                                                AirLLM needs to be installed for local inference.
                                                This requires Python and ~2GB for dependencies.
                                            </p>
                                            {installing ? (
                                                <div className="mt-3 flex items-center gap-2 text-amber-200 text-sm">
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                    {installProgress}
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={handleInstall}
                                                    className="mt-3 px-4 py-2 bg-amber-500 text-black rounded-lg text-sm font-medium hover:bg-amber-400 transition-colors flex items-center gap-2"
                                                >
                                                    <Download className="w-4 h-4" />
                                                    Install Light Brain
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {installed && (
                                <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg flex items-center gap-2 text-green-400">
                                    <CheckCircle className="w-4 h-4" />
                                    <span className="text-sm">Light Brain installed and ready</span>
                                </div>
                            )}

                            {/* Hardware Info */}
                            {hardwareInfo && (
                                <div className="space-y-3">
                                    <div className="text-nero-text-muted text-xs uppercase tracking-wider">
                                        Your Hardware
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="p-3 bg-nero-bg rounded-lg flex items-center gap-3">
                                            <Cpu className="w-4 h-4 text-blue-400" />
                                            <div>
                                                <div className="text-white text-sm">{hardwareInfo.ram_gb} GB RAM</div>
                                                <div className="text-nero-text-muted text-xs">
                                                    {hardwareInfo.available_ram_gb} GB available
                                                </div>
                                            </div>
                                        </div>
                                        <div className="p-3 bg-nero-bg rounded-lg flex items-center gap-3">
                                            <HardDrive className="w-4 h-4 text-green-400" />
                                            <div>
                                                <div className="text-white text-sm">
                                                    {hardwareInfo.gpu_available ? (
                                                        `${hardwareInfo.gpu_vram_gb} GB VRAM`
                                                    ) : (
                                                        'CPU Mode'
                                                    )}
                                                </div>
                                                <div className="text-nero-text-muted text-xs">
                                                    {hardwareInfo.gpu_name || hardwareInfo.platform}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    {hardwareInfo.recommended_tier && (
                                        <div className="text-nero-text-muted text-xs flex items-center gap-1">
                                            <Info className="w-3 h-3" />
                                            Recommended: {MODEL_TIERS[hardwareInfo.recommended_tier as ModelTier]?.name}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Model Selection */}
                            <div className="space-y-3">
                                <div className="text-nero-text-muted text-xs uppercase tracking-wider">
                                    Model Size
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    {(Object.entries(MODEL_TIERS) as [ModelTier, typeof MODEL_TIERS.tiny][]).map(([tier, info]) => (
                                        <button
                                            key={tier}
                                            onClick={() => setModelTier(tier)}
                                            className={`p-3 rounded-lg border transition-all text-left ${modelTier === tier
                                                ? 'border-purple-500 bg-purple-500/10'
                                                : 'border-nero-border hover:border-nero-text-muted'
                                                }`}
                                        >
                                            <div className="flex items-center gap-2">
                                                <span className="text-lg">{info.icon}</span>
                                                <span className="text-white text-sm font-medium">{info.name}</span>
                                            </div>
                                            <div className="text-nero-text-muted text-xs mt-1">{info.desc}</div>
                                            {hardwareInfo && (
                                                <div className="text-purple-400 text-xs mt-1">
                                                    ~{estimateInferenceTime(tier, hardwareInfo)}
                                                </div>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Advanced Settings */}
                            <div>
                                <button
                                    onClick={() => setShowAdvanced(!showAdvanced)}
                                    className="flex items-center gap-2 text-nero-text-muted text-sm hover:text-white transition-colors"
                                >
                                    <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                                    Advanced Settings
                                </button>

                                {showAdvanced && (
                                    <div className="mt-3 space-y-3 pl-6">
                                        {/* Compression */}
                                        <div className="space-y-2">
                                            <label className="text-nero-text-muted text-xs">Compression</label>
                                            <div className="flex gap-2">
                                                {[
                                                    { value: null, label: 'None' },
                                                    { value: '8bit', label: '8-bit' },
                                                    { value: '4bit', label: '4-bit (fastest)' },
                                                ].map((opt) => (
                                                    <button
                                                        key={opt.value || 'none'}
                                                        onClick={() => setCompression(opt.value as typeof compression)}
                                                        className={`px-3 py-1.5 rounded text-xs transition-colors ${compression === opt.value
                                                            ? 'bg-purple-500 text-white'
                                                            : 'bg-nero-bg text-nero-text-muted hover:text-white'
                                                            }`}
                                                    >
                                                        {opt.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Auto Fallback */}
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="text-white text-sm">Auto Fallback</div>
                                                <div className="text-nero-text-muted text-xs">
                                                    Use cloud API if local fails
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => setAutoFallback(!autoFallback)}
                                                className={`relative w-10 h-5 rounded-full transition-colors ${autoFallback ? 'bg-purple-500' : 'bg-nero-border'
                                                    }`}
                                            >
                                                <div
                                                    className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${autoFallback ? 'translate-x-5' : ''
                                                        }`}
                                                />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between p-4 border-t border-nero-border bg-nero-bg/50">
                    <p className="text-nero-text-muted text-xs">
                        🧠 Powered by AirLLM layer-wise inference
                    </p>
                    <button
                        onClick={onClose}
                        className="px-4 py-2 bg-nero-border text-white rounded-lg text-sm hover:bg-nero-text-muted/30 transition-colors"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    )
}
