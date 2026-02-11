/**
 * Inference Progress
 * Shows layer-by-layer progress for AirLLM inference
 */

import { Loader2, Zap, AlertTriangle } from 'lucide-react'

interface InferenceProgressProps {
    status: 'idle' | 'loading_model' | 'loading_layer' | 'generating' | 'complete' | 'error'
    currentLayer?: number
    totalLayers?: number
    modelName?: string
    estimatedTime?: string
    error?: string
}

export default function InferenceProgress({
    status,
    currentLayer = 0,
    totalLayers = 32,
    modelName,
    estimatedTime,
    error
}: InferenceProgressProps) {
    if (status === 'idle') return null

    const progress = totalLayers > 0 ? (currentLayer / totalLayers) * 100 : 0

    return (
        <div className="p-4 bg-nero-sidebar border border-nero-border rounded-lg space-y-3">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {status === 'error' ? (
                        <AlertTriangle className="w-4 h-4 text-red-400" />
                    ) : status === 'complete' ? (
                        <Zap className="w-4 h-4 text-green-400" />
                    ) : (
                        <Loader2 className="w-4 h-4 text-purple-400 animate-spin" />
                    )}
                    <span className="text-white text-sm font-medium">
                        {status === 'loading_model' && 'Loading model...'}
                        {status === 'loading_layer' && `Processing layer ${currentLayer}/${totalLayers}`}
                        {status === 'generating' && 'Generating...'}
                        {status === 'complete' && 'Complete!'}
                        {status === 'error' && 'Error'}
                    </span>
                </div>
                {modelName && (
                    <span className="text-nero-text-muted text-xs">{modelName}</span>
                )}
            </div>

            {/* Progress bar */}
            {(status === 'loading_layer' || status === 'generating') && (
                <div className="space-y-1">
                    <div className="h-2 bg-nero-bg rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all duration-300"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                    <div className="flex justify-between text-xs text-nero-text-muted">
                        <span>Layer {currentLayer} of {totalLayers}</span>
                        {estimatedTime && <span>~{estimatedTime} remaining</span>}
                    </div>
                </div>
            )}

            {/* Warning for slow inference */}
            {status === 'loading_layer' && totalLayers >= 40 && (
                <div className="flex items-start gap-2 p-2 bg-amber-500/10 border border-amber-500/30 rounded text-amber-200 text-xs">
                    <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    <span>
                        Layer-wise inference can take 2-10 minutes for large models.
                        Consider using a smaller model or cloud API for faster results.
                    </span>
                </div>
            )}

            {/* Error display */}
            {status === 'error' && error && (
                <div className="p-2 bg-red-500/10 border border-red-500/30 rounded text-red-300 text-sm">
                    {error}
                </div>
            )}
        </div>
    )
}
