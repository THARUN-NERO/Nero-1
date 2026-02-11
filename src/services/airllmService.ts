/**
 * AirLLM Service
 * Frontend service for communicating with AirLLM Tauri commands
 */

import { invoke } from '@tauri-apps/api/core'
import { useAirLLMStore, ModelTier, CompressionMode, HardwareInfo, InstallationStatus, ModelInfo } from '../stores/airllmStore'

export interface CurateRequest {
    code: string
    vision: string
    model_tier?: ModelTier
    compression?: CompressionMode
    max_tokens?: number
}

export interface CurateResult {
    success: boolean
    result?: {
        files?: Array<{
            path: string
            content: string
            description: string
        }>
        summary?: string
        gaps?: string
        raw_output?: string
    }
    error?: string
}

export interface DiskSpaceInfo {
    sufficient: boolean
    available_gb: number
    required_gb: number
    cache_path: string
}

export interface CacheCleanupResult {
    cleaned_models: number
    freed_gb: number
}

/**
 * Check if AirLLM is installed and ready
 */
export async function checkAirLLMStatus(): Promise<InstallationStatus> {
    try {
        const status = await invoke<InstallationStatus>('check_airllm_status')
        useAirLLMStore.getState().setInstalled(status.ready)
        return status
    } catch (error) {
        console.error('Failed to check AirLLM status:', error)
        return {
            airllm: false,
            torch: false,
            transformers: false,
            bitsandbytes: false,
            cuda_available: false,
            ready: false,
        }
    }
}

/**
 * Install AirLLM dependencies
 */
export async function setupAirLLM(
    onProgress?: (message: string) => void
): Promise<boolean> {
    const store = useAirLLMStore.getState()

    try {
        store.setInstalling(true)
        store.setInstallProgress('Installing AirLLM dependencies...')
        onProgress?.('Installing AirLLM dependencies...')

        await invoke<string>('setup_airllm')

        store.setInstallProgress('Installation complete!')
        onProgress?.('Installation complete!')
        store.setInstalled(true)
        store.setInstalling(false)

        return true
    } catch (error) {
        const message = `Installation failed: ${error}`
        store.setInstallProgress(message)
        onProgress?.(message)
        store.setInstalling(false)
        return false
    }
}

/**
 * Get hardware information for model recommendations
 */
export async function getHardwareInfo(): Promise<HardwareInfo | null> {
    try {
        const info = await invoke<HardwareInfo>('get_hardware_info')
        useAirLLMStore.getState().setHardwareInfo(info)
        return info
    } catch (error) {
        console.error('Failed to get hardware info:', error)
        return null
    }
}

/**
 * List available models
 */
export async function listModels(): Promise<{
    registry: Record<string, ModelInfo>
    downloaded: Array<{ id: string; size_gb: number; path: string }>
}> {
    try {
        const result = await invoke<{
            registry: Record<string, ModelInfo>
            downloaded: Array<{ id: string; size_gb: number; path: string }>
        }>('list_airllm_models')

        useAirLLMStore.getState().setAvailableModels(result.registry)
        useAirLLMStore.getState().setDownloadedModels(result.downloaded.map(m => m.id))

        return result
    } catch (error) {
        console.error('Failed to list models:', error)
        return { registry: {}, downloaded: [] }
    }
}

/**
 * Curate code using local LLM
 */
export async function curateWithAirLLM(request: CurateRequest): Promise<CurateResult> {
    const store = useAirLLMStore.getState()

    // Use store settings as defaults
    const fullRequest = {
        code: request.code,
        vision: request.vision,
        model_tier: request.model_tier || store.modelTier,
        compression: request.compression || store.compression,
        max_tokens: request.max_tokens || 2048,
    }

    try {
        const result = await invoke<CurateResult>('curate_with_airllm', { request: fullRequest })
        return result
    } catch (error) {
        // If auto-fallback is enabled, we should signal to use cloud API
        if (store.autoFallback) {
            return {
                success: false,
                error: `Local LLM failed: ${error}. Consider using cloud API.`,
            }
        }
        return {
            success: false,
            error: String(error),
        }
    }
}

/**
 * Get recommended model tier based on hardware
 */
export function getRecommendedTier(hardware: HardwareInfo): ModelTier {
    const vram = hardware.gpu_vram_gb || 0
    const ram = hardware.ram_gb || 4

    if (vram >= 8 || ram >= 32) {
        return 'medium'
    } else if (vram >= 4 || ram >= 16) {
        return 'small'
    }
    return 'tiny'
}

/**
 * Estimate inference time based on model and hardware
 */
export function estimateInferenceTime(
    modelTier: ModelTier,
    hardware: HardwareInfo
): string {
    const hasGPU = hardware.gpu_available && hardware.gpu_vram_gb >= 4

    const estimates: Record<ModelTier, { gpu: string; cpu: string }> = {
        tiny: { gpu: '5-15s', cpu: '30s-1m' },
        small: { gpu: '15-30s', cpu: '1-3m' },
        medium: { gpu: '30s-2m', cpu: '3-10m' },
        large: { gpu: '2-10m', cpu: '10-30m' },
    }

    return hasGPU ? estimates[modelTier].gpu : estimates[modelTier].cpu
}

/**
 * Check disk space for model downloads
 */
export async function checkDiskSpace(requiredGB: number = 5): Promise<DiskSpaceInfo> {
    try {
        return await invoke<DiskSpaceInfo>('check_disk_space', { required_gb: requiredGB })
    } catch (error) {
        console.error('Failed to check disk space:', error)
        return {
            sufficient: true, // Assume OK if can't check
            available_gb: 0,
            required_gb: requiredGB,
            cache_path: '',
        }
    }
}

/**
 * Cleanup old cached models
 */
export async function cleanupCache(maxAgeDays: number = 30): Promise<CacheCleanupResult> {
    try {
        return await invoke<CacheCleanupResult>('cleanup_cache', { max_age_days: maxAgeDays })
    } catch (error) {
        console.error('Failed to cleanup cache:', error)
        return { cleaned_models: 0, freed_gb: 0 }
    }
}

/**
 * Save HF token securely
 */
export async function saveHFToken(token: string): Promise<boolean> {
    try {
        await invoke('save_hf_token', { token })
        return true
    } catch (error) {
        console.error('Failed to save HF token:', error)
        return false
    }
}

/**
 * Check if a model is gated and requires HF token
 */
export function isGatedModel(modelTier: ModelTier): boolean {
    return modelTier === 'large' // Llama-2-70B is gated
}

