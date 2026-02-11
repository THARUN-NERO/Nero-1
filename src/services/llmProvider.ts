import { curateWithAirLLM } from './airllmService'

export type LLMProvider = 'gemini' | 'openai' | 'claude' | 'airllm' | 'custom' | 'ollama'

export interface ProviderConfig {
    provider: LLMProvider
    apiKey?: string
    baseUrl?: string
    model?: string
}

export interface LLMMessage {
    role: 'user' | 'assistant' | 'system'
    content: string
}

export interface LLMResponse {
    text: string
    model: string
    provider: LLMProvider
    usage?: {
        promptTokens: number
        completionTokens: number
        totalTokens: number
    }
    error?: string
}

// Default configurations
const PROVIDER_DEFAULTS: Record<LLMProvider, { baseUrl: string; model: string }> = {
    gemini: {
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
        model: 'gemini-2.0-flash'
    },
    openai: {
        baseUrl: 'https://api.openai.com/v1',
        model: 'gpt-4o-mini'
    },
    claude: {
        baseUrl: 'https://api.anthropic.com/v1',
        model: 'claude-3-haiku-20240307'
    },
    airllm: {
        baseUrl: 'local',
        model: 'Llama-3-8B-Instruct'
    },
    ollama: {
        baseUrl: 'http://localhost:11434/api',
        model: 'llama3'
    },
    custom: {
        baseUrl: 'http://localhost:1234/v1',
        model: 'local-model'
    }
}

// Get stored provider config from localStorage
export function getStoredConfig(): ProviderConfig {
    try {
        const stored = localStorage.getItem('nero_llm_config')
        if (stored) {
            return JSON.parse(stored)
        }
    } catch {
        // Ignore parse errors
    }

    // Default to Gemini with env var
    return {
        provider: 'airllm',
        apiKey: '',
        model: PROVIDER_DEFAULTS.airllm.model
    }
}

// Save provider config
export function saveConfig(config: ProviderConfig): void {
    localStorage.setItem('nero_llm_config', JSON.stringify(config))
}

// Alias for getStoredConfig - used by streaming service
export const getActiveConfig = getStoredConfig

// Get all API keys from env
export function getEnvKeys(): Partial<Record<LLMProvider, string>> {
    return {
        gemini: import.meta.env.VITE_GEMINI_API_KEY,
        openai: import.meta.env.VITE_OPENAI_API_KEY,
        claude: import.meta.env.VITE_CLAUDE_API_KEY,
    }
}

/**
 * Universal chat function - works with any provider
 */
export async function chat(
    messages: LLMMessage[],
    config?: Partial<ProviderConfig>
): Promise<LLMResponse> {
    const fullConfig = { ...getStoredConfig(), ...config }

    switch (fullConfig.provider) {
        case 'gemini':
            return chatGemini(messages, fullConfig)
        case 'openai':
            return chatOpenAI(messages, fullConfig)
        case 'claude':
            return chatClaude(messages, fullConfig)
        case 'airllm':
            return chatAirLLM(messages, fullConfig)
        case 'custom':
            return chatCustom(messages, fullConfig)
        default:
            return { text: 'Unknown provider', model: '', provider: 'gemini', error: 'Unknown provider' }
    }
}

// Gemini implementation
async function chatGemini(messages: LLMMessage[], config: ProviderConfig): Promise<LLMResponse> {
    const apiKey = config.apiKey || import.meta.env.VITE_GEMINI_API_KEY
    const model = config.model || PROVIDER_DEFAULTS.gemini.model
    const baseUrl = config.baseUrl || PROVIDER_DEFAULTS.gemini.baseUrl

    if (!apiKey) {
        return { text: 'Gemini API key not configured', model, provider: 'gemini', error: 'Missing API key' }
    }

    try {
        // Convert to Gemini format
        const contents = messages
            .filter(m => m.role !== 'system')
            .map(m => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }]
            }))

        // Prepend system message as user context
        const systemMsg = messages.find(m => m.role === 'system')
        if (systemMsg) {
            contents.unshift(
                { role: 'user', parts: [{ text: systemMsg.content }] },
                { role: 'model', parts: [{ text: 'I understand. How can I help?' }] }
            )
        }

        const response = await fetch(`${baseUrl}/${model}:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents,
                generationConfig: { temperature: 0.7, maxOutputTokens: 8192 }
            })
        })

        const data = await response.json()

        if (!response.ok) {
            const errMsg = data.error?.message || 'Gemini API error'
            if (errMsg.includes('quota') || errMsg.includes('rate')) {
                return { text: '⏳ Rate limit reached. Wait 10 seconds.', model, provider: 'gemini', error: 'Rate limited' }
            }
            return { text: errMsg, model, provider: 'gemini', error: errMsg }
        }

        return {
            text: data.candidates?.[0]?.content?.parts?.[0]?.text || '',
            model,
            provider: 'gemini',
            usage: data.usageMetadata ? {
                promptTokens: data.usageMetadata.promptTokenCount || 0,
                completionTokens: data.usageMetadata.candidatesTokenCount || 0,
                totalTokens: data.usageMetadata.totalTokenCount || 0
            } : undefined
        }
    } catch (error) {
        return { text: `Error: ${(error as Error).message}`, model, provider: 'gemini', error: (error as Error).message }
    }
}

// OpenAI implementation
async function chatOpenAI(messages: LLMMessage[], config: ProviderConfig): Promise<LLMResponse> {
    const apiKey = config.apiKey || import.meta.env.VITE_OPENAI_API_KEY
    const model = config.model || PROVIDER_DEFAULTS.openai.model
    const baseUrl = config.baseUrl || PROVIDER_DEFAULTS.openai.baseUrl

    if (!apiKey) {
        return { text: 'OpenAI API key not configured', model, provider: 'openai', error: 'Missing API key' }
    }

    try {
        const response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model,
                messages: messages.map(m => ({ role: m.role, content: m.content })),
                temperature: 0.7,
                max_tokens: 4096
            })
        })

        const data = await response.json()

        if (!response.ok) {
            return { text: data.error?.message || 'OpenAI API error', model, provider: 'openai', error: data.error?.message }
        }

        return {
            text: data.choices?.[0]?.message?.content || '',
            model,
            provider: 'openai',
            usage: data.usage ? {
                promptTokens: data.usage.prompt_tokens,
                completionTokens: data.usage.completion_tokens,
                totalTokens: data.usage.total_tokens
            } : undefined
        }
    } catch (error) {
        return { text: `Error: ${(error as Error).message}`, model, provider: 'openai', error: (error as Error).message }
    }
}

// Claude/Anthropic implementation
async function chatClaude(messages: LLMMessage[], config: ProviderConfig): Promise<LLMResponse> {
    const apiKey = config.apiKey || import.meta.env.VITE_CLAUDE_API_KEY
    const model = config.model || PROVIDER_DEFAULTS.claude.model
    const baseUrl = config.baseUrl || PROVIDER_DEFAULTS.claude.baseUrl

    if (!apiKey) {
        return { text: 'Claude API key not configured', model, provider: 'claude', error: 'Missing API key' }
    }

    try {
        // Extract system message
        const systemMsg = messages.find(m => m.role === 'system')?.content || ''
        const chatMessages = messages
            .filter(m => m.role !== 'system')
            .map(m => ({ role: m.role, content: m.content }))

        const response = await fetch(`${baseUrl}/messages`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model,
                max_tokens: 4096,
                system: systemMsg,
                messages: chatMessages
            })
        })

        const data = await response.json()

        if (!response.ok) {
            return { text: data.error?.message || 'Claude API error', model, provider: 'claude', error: data.error?.message }
        }

        return {
            text: data.content?.[0]?.text || '',
            model,
            provider: 'claude',
            usage: data.usage ? {
                promptTokens: data.usage.input_tokens,
                completionTokens: data.usage.output_tokens,
                totalTokens: data.usage.input_tokens + data.usage.output_tokens
            } : undefined
        }
    } catch (error) {
        return { text: `Error: ${(error as Error).message}`, model, provider: 'claude', error: (error as Error).message }
    }
}

// AirLLM (Internal Local) Implementation
async function chatAirLLM(messages: LLMMessage[], _config: ProviderConfig): Promise<LLMResponse> {
    const model = 'AirLLM (Local)'

    try {
        // Flatten messages into a single "vision" prompt (System + User context)
        // AirLLM curated command is designed for "prompt" -> "result"
        // It's not a chat model per se, but we can adapt it.
        const prompt = messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n\n')

        const result = await curateWithAirLLM({
            vision: prompt,
            code: "" // We rely on prompt for everything in chat mode
        })

        if (!result.success || !result.result) {
            return {
                text: result.error || 'AirLLM failed to generate response',
                model,
                provider: 'airllm',
                error: result.error
            }
        }

        // AirLLM returns structured data { summary, files }
        // We combine them for the chat response
        let responseText = result.result.summary || ''

        if (result.result.files && result.result.files.length > 0) {
            responseText += '\n\n' + result.result.files.map(f => `\`\`\`${f.path.split('.').pop()}\n${f.content}\n\`\`\``).join('\n')
        }

        return {
            text: responseText,
            model,
            provider: 'airllm'
        }
    } catch (error) {
        return {
            text: `Local Brain Error: ${(error as Error).message}`,
            model,
            provider: 'airllm',
            error: (error as Error).message
        }
    }
}

// Custom (OpenAI Compatible) Implementation
async function chatCustom(messages: LLMMessage[], config: ProviderConfig): Promise<LLMResponse> {
    const apiKey = config.apiKey || 'not-needed'
    const model = config.model || 'local-model'
    const baseUrl = config.baseUrl || 'http://localhost:1234/v1'

    try {
        const response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model,
                messages: messages.map(m => ({ role: m.role, content: m.content })),
                temperature: 0.7
            })
        })

        const data = await response.json()

        if (!response.ok) {
            return { text: data.error?.message || 'Custom API error', model, provider: 'custom', error: data.error?.message }
        }

        return {
            text: data.choices?.[0]?.message?.content || '',
            model,
            provider: 'custom',
            usage: data.usage ? {
                promptTokens: data.usage.prompt_tokens,
                completionTokens: data.usage.completion_tokens,
                totalTokens: data.usage.total_tokens
            } : undefined
        }
    } catch (error) {
        return { text: `Error: ${(error as Error).message}`, model, provider: 'custom', error: (error as Error).message }
    }
}

/**
 * Test connection to a provider
 */
export async function testConnection(config: ProviderConfig): Promise<{ success: boolean; message: string }> {
    const response = await chat([{ role: 'user', content: 'Say "OK" if you can hear me.' }], config)

    if (response.error) {
        return { success: false, message: response.error }
    }

    return { success: true, message: `Connected to ${config.provider}: ${response.model}` }
}

/**
 * List available providers and their status
 */
export function listProviders(): { provider: LLMProvider; configured: boolean; model: string }[] {
    const keys = getEnvKeys()

    return [
        { provider: 'gemini', configured: !!keys.gemini, model: PROVIDER_DEFAULTS.gemini.model },
        { provider: 'openai', configured: !!keys.openai, model: PROVIDER_DEFAULTS.openai.model },
        { provider: 'claude', configured: !!keys.claude, model: PROVIDER_DEFAULTS.claude.model },
        { provider: 'airllm', configured: true, model: 'Local (Embedded)' },
        { provider: 'custom', configured: false, model: 'Custom Endpoint' },
    ]
}
