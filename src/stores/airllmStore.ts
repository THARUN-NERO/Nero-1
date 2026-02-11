/**
 * AirLLM Store
 * State management for Light Brain (local LLM) mode
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ModelTier = 'tiny' | 'small' | 'medium' | 'large'
export type CompressionMode = '4bit' | '8bit' | null

export interface HardwareInfo {
    ram_gb: number
    available_ram_gb: number
    cpu_count: number
    platform: string
    gpu_available: boolean
    gpu_vram_gb: number
    gpu_name?: string
    recommended_tier?: ModelTier
    recommended_compression?: CompressionMode
}

export interface InstallationStatus {
    airllm: boolean
    torch: boolean
    transformers: boolean
    bitsandbytes: boolean
    cuda_available: boolean
    ready: boolean
    airllm_version?: string
    torch_version?: string
}

export interface ModelInfo {
    id: string
    name: string
    size_gb: number
    ram_required: number
    note?: string
}

interface AirLLMStore {
    // Settings
    enabled: boolean
    modelTier: ModelTier
    compression: CompressionMode
    autoFallback: boolean

    // Status
    installed: boolean
    installing: boolean
    installProgress: string
    hardwareInfo: HardwareInfo | null
    availableModels: Record<string, ModelInfo>
    downloadedModels: string[]

    // Actions
    setEnabled: (enabled: boolean) => void
    setModelTier: (tier: ModelTier) => void
    setCompression: (compression: CompressionMode) => void
    setAutoFallback: (fallback: boolean) => void
    setInstalled: (installed: boolean) => void
    setInstalling: (installing: boolean) => void
    setInstallProgress: (progress: string) => void
    setHardwareInfo: (info: HardwareInfo) => void
    setAvailableModels: (models: Record<string, ModelInfo>) => void
    setDownloadedModels: (models: string[]) => void
}

export const useAirLLMStore = create<AirLLMStore>()(
    persist(
        (set) => ({
            // Default settings
            enabled: false,
            modelTier: 'small',
            compression: null,
            autoFallback: true,

            // Default status
            installed: false,
            installing: false,
            installProgress: '',
            hardwareInfo: null,
            availableModels: {},
            downloadedModels: [],

            // Actions
            setEnabled: (enabled) => set({ enabled }),
            setModelTier: (modelTier) => set({ modelTier }),
            setCompression: (compression) => set({ compression }),
            setAutoFallback: (autoFallback) => set({ autoFallback }),
            setInstalled: (installed) => set({ installed }),
            setInstalling: (installing) => set({ installing }),
            setInstallProgress: (installProgress) => set({ installProgress }),
            setHardwareInfo: (hardwareInfo) => set({ hardwareInfo }),
            setAvailableModels: (availableModels) => set({ availableModels }),
            setDownloadedModels: (downloadedModels) => set({ downloadedModels }),
        }),
        {
            name: 'nero-airllm',
            partialize: (state) => ({
                enabled: state.enabled,
                modelTier: state.modelTier,
                compression: state.compression,
                autoFallback: state.autoFallback,
            }),
        }
    )
)
