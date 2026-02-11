/**
 * Streaming AI Service
 * Real-time token streaming for faster perceived response times
 */

import { getActiveConfig } from './llmProvider'

export interface StreamCallbacks {
    onToken: (token: string) => void
    onComplete: (fullResponse: string) => void
    onError: (error: Error) => void
}

/**
 * Stream response from Gemini API
 */
export async function streamGeminiResponse(
    prompt: string,
    callbacks: StreamCallbacks,
    signal?: AbortSignal
): Promise<void> {
    const config = getActiveConfig()
    const apiKey = config.apiKey || import.meta.env.VITE_GEMINI_API_KEY

    if (!apiKey) {
        callbacks.onError(new Error('No Gemini API key configured'))
        return
    }

    const url = `https://generativelanguage.googleapis.com/v1/models/${config.model}:streamGenerateContent?key=${apiKey}&alt=sse`

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 8192,
                }
            }),
            signal
        })

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`)
        }

        const reader = response.body?.getReader()
        if (!reader) {
            throw new Error('No response body')
        }

        const decoder = new TextDecoder()
        let fullResponse = ''

        while (true) {
            const { done, value } = await reader.read()
            if (done) break

            const chunk = decoder.decode(value, { stream: true })
            const lines = chunk.split('\n')

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    try {
                        const data = JSON.parse(line.slice(6))
                        const text = data.candidates?.[0]?.content?.parts?.[0]?.text
                        if (text) {
                            fullResponse += text
                            callbacks.onToken(text)
                        }
                    } catch {
                        // Skip malformed JSON
                    }
                }
            }
        }

        callbacks.onComplete(fullResponse)
    } catch (error) {
        if ((error as Error).name === 'AbortError') {
            callbacks.onComplete('')
        } else {
            callbacks.onError(error as Error)
        }
    }
}

/**
 * Stream response from OpenAI API
 */
export async function streamOpenAIResponse(
    prompt: string,
    callbacks: StreamCallbacks,
    signal?: AbortSignal
): Promise<void> {
    const config = getActiveConfig()
    const apiKey = config.apiKey || import.meta.env.VITE_OPENAI_API_KEY

    if (!apiKey) {
        callbacks.onError(new Error('No OpenAI API key configured'))
        return
    }

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: config.model || 'gpt-4o',
                messages: [{ role: 'user', content: prompt }],
                stream: true
            }),
            signal
        })

        if (!response.ok) {
            throw new Error(`API error: ${response.status}`)
        }

        const reader = response.body?.getReader()
        if (!reader) throw new Error('No response body')

        const decoder = new TextDecoder()
        let fullResponse = ''

        while (true) {
            const { done, value } = await reader.read()
            if (done) break

            const chunk = decoder.decode(value, { stream: true })
            const lines = chunk.split('\n')

            for (const line of lines) {
                if (line.startsWith('data: ') && line !== 'data: [DONE]') {
                    try {
                        const data = JSON.parse(line.slice(6))
                        const content = data.choices?.[0]?.delta?.content
                        if (content) {
                            fullResponse += content
                            callbacks.onToken(content)
                        }
                    } catch {
                        // Skip malformed JSON
                    }
                }
            }
        }

        callbacks.onComplete(fullResponse)
    } catch (error) {
        if ((error as Error).name === 'AbortError') {
            callbacks.onComplete('')
        } else {
            callbacks.onError(error as Error)
        }
    }
}

/**
 * Universal streaming function - uses active provider
 */
export async function streamAIResponse(
    prompt: string,
    callbacks: StreamCallbacks,
    signal?: AbortSignal
): Promise<void> {
    const config = getActiveConfig()

    switch (config.provider) {
        case 'gemini':
            return streamGeminiResponse(prompt, callbacks, signal)
        case 'openai':
            return streamOpenAIResponse(prompt, callbacks, signal)
        case 'claude':
            // Claude streaming would be similar
            callbacks.onError(new Error('Claude streaming not yet implemented'))
            break
        case 'ollama':
            return streamOllamaResponse(prompt, callbacks, signal, config.baseUrl)
        default:
            callbacks.onError(new Error('Unknown provider'))
    }
}

/**
 * Stream response from Ollama (local)
 */
async function streamOllamaResponse(
    prompt: string,
    callbacks: StreamCallbacks,
    signal?: AbortSignal,
    baseUrl?: string
): Promise<void> {
    const url = baseUrl || 'http://localhost:11434/api'

    try {
        const response = await fetch(`${url}/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: getActiveConfig().model || 'llama3.2',
                prompt,
                stream: true
            }),
            signal
        })

        if (!response.ok) {
            throw new Error(`Ollama error: ${response.status}`)
        }

        const reader = response.body?.getReader()
        if (!reader) throw new Error('No response body')

        const decoder = new TextDecoder()
        let fullResponse = ''

        while (true) {
            const { done, value } = await reader.read()
            if (done) break

            const chunk = decoder.decode(value, { stream: true })
            const lines = chunk.split('\n')

            for (const line of lines) {
                if (line.trim()) {
                    try {
                        const data = JSON.parse(line)
                        if (data.response) {
                            fullResponse += data.response
                            callbacks.onToken(data.response)
                        }
                    } catch {
                        // Skip malformed JSON
                    }
                }
            }
        }

        callbacks.onComplete(fullResponse)
    } catch (error) {
        if ((error as Error).name === 'AbortError') {
            callbacks.onComplete('')
        } else {
            callbacks.onError(error as Error)
        }
    }
}

/**
 * Create an abort controller for cancellable requests
 */
export function createStreamController(): AbortController {
    return new AbortController()
}
