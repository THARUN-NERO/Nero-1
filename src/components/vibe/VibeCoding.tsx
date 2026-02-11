/**
 * Vibe Coding Mode
 * Voice input interface for describing what code to paste
 * 
 * NOTE: This does NOT generate code. It helps users describe:
 * - What code they want to paste
 * - What they're looking for from other AIs
 * - Organize and curate pasted code
 * 
 * Following the Curator Philosophy: Nero doesn't write code, it curates code.
 */

import { useState, useRef, useCallback } from 'react'
import { Mic, MicOff, Wand2, Copy, Check, Sparkles } from 'lucide-react'

interface VibeCodingProps {
    isOpen: boolean
    onClose: () => void
    onPromptGenerated: (prompt: string) => void
}

// Web Speech API types
interface SpeechRecognitionEvent {
    resultIndex: number
    results: SpeechRecognitionResultList
}

interface SpeechRecognitionErrorEvent {
    error: string
}

interface SpeechRecognitionResultList {
    length: number
    [index: number]: SpeechRecognitionResult
}

interface SpeechRecognitionResult {
    isFinal: boolean
    [index: number]: SpeechRecognitionAlternative
}

interface SpeechRecognitionAlternative {
    transcript: string
}

interface SpeechRecognitionInstance {
    continuous: boolean
    interimResults: boolean
    lang: string
    onresult: ((event: SpeechRecognitionEvent) => void) | null
    onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
    onend: (() => void) | null
    start: () => void
    stop: () => void
}

export default function VibeCoding({ isOpen, onClose, onPromptGenerated }: VibeCodingProps) {
    const [isListening, setIsListening] = useState(false)
    const [transcript, setTranscript] = useState('')
    const [generatedPrompt, setGeneratedPrompt] = useState('')
    const [copied, setCopied] = useState(false)
    const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)

    const startListening = useCallback(() => {
        // Check for browser support
        const windowWithSpeech = window as unknown as {
            SpeechRecognition?: new () => SpeechRecognitionInstance
            webkitSpeechRecognition?: new () => SpeechRecognitionInstance
        }

        const SpeechRecognitionConstructor = windowWithSpeech.SpeechRecognition || windowWithSpeech.webkitSpeechRecognition

        if (!SpeechRecognitionConstructor) {
            alert('Speech recognition is not supported in this browser. Try Chrome or Edge.')
            return
        }

        recognitionRef.current = new SpeechRecognitionConstructor()

        recognitionRef.current.continuous = true
        recognitionRef.current.interimResults = true
        recognitionRef.current.lang = 'en-US'

        recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
            let interimTranscript = ''
            let finalTranscript = ''

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const result = event.results[i]
                if (result.isFinal) {
                    finalTranscript += result[0].transcript
                } else {
                    interimTranscript += result[0].transcript
                }
            }

            setTranscript(prev => prev + finalTranscript + interimTranscript)
        }

        recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
            console.error('Speech recognition error:', event.error)
            setIsListening(false)
        }

        recognitionRef.current.onend = () => {
            setIsListening(false)
        }

        recognitionRef.current.start()
        setIsListening(true)
    }, [])

    const stopListening = useCallback(() => {
        if (recognitionRef.current) {
            recognitionRef.current.stop()
        }
        setIsListening(false)
    }, [])

    const generatePromptForOtherAI = () => {
        if (!transcript.trim()) return

        // Convert vibe description into a structured prompt for other AIs
        const prompt = convertToPrompt(transcript)
        setGeneratedPrompt(prompt)
    }

    const copyPrompt = async () => {
        if (!generatedPrompt) return
        await navigator.clipboard.writeText(generatedPrompt)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    const usePrompt = () => {
        if (generatedPrompt) {
            onPromptGenerated(generatedPrompt)
            onClose()
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-nero-sidebar border border-nero-border rounded-lg w-[600px] overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-nero-border">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-lg">
                            <Wand2 className="w-5 h-5 text-purple-400" />
                        </div>
                        <div>
                            <h2 className="text-white font-semibold">Vibe Coding</h2>
                            <p className="text-nero-text-muted text-sm">Describe what you need, get a prompt for any AI</p>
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
                <div className="p-4 space-y-4">
                    {/* Voice Input Section */}
                    <div className="bg-nero-bg rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-nero-text-muted text-sm">
                                {isListening ? 'Listening...' : 'Tap to speak your idea'}
                            </span>
                            <Sparkles className="w-4 h-4 text-purple-400" />
                        </div>

                        <div className="flex flex-col items-center py-6">
                            <button
                                onClick={isListening ? stopListening : startListening}
                                className={`p-6 rounded-full transition-all ${isListening
                                        ? 'bg-red-500 animate-pulse'
                                        : 'bg-gradient-to-br from-purple-500 to-pink-500 hover:scale-105'
                                    }`}
                            >
                                {isListening ? (
                                    <MicOff className="w-8 h-8 text-white" />
                                ) : (
                                    <Mic className="w-8 h-8 text-white" />
                                )}
                            </button>
                            <p className="text-nero-text-muted text-sm mt-3">
                                {isListening ? 'Click to stop' : 'Click to start'}
                            </p>
                        </div>

                        {/* Transcript */}
                        {transcript && (
                            <div className="mt-4">
                                <label className="text-nero-text-muted text-xs mb-1 block">Your description:</label>
                                <textarea
                                    value={transcript}
                                    onChange={(e) => setTranscript(e.target.value)}
                                    className="w-full bg-nero-sidebar border border-nero-border rounded-lg p-3 text-white text-sm resize-none h-24"
                                    placeholder="Your spoken words appear here..."
                                />
                            </div>
                        )}
                    </div>

                    {/* Generate Button */}
                    {transcript && !generatedPrompt && (
                        <button
                            onClick={generatePromptForOtherAI}
                            className="w-full py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
                        >
                            ✨ Generate Prompt for AI
                        </button>
                    )}

                    {/* Generated Prompt */}
                    {generatedPrompt && (
                        <div className="bg-nero-bg rounded-lg p-4">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-white font-medium">Generated Prompt</span>
                                <button
                                    onClick={copyPrompt}
                                    className="flex items-center gap-1 text-nero-text-muted hover:text-white text-sm"
                                >
                                    {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                                    {copied ? 'Copied!' : 'Copy'}
                                </button>
                            </div>
                            <p className="text-nero-text text-sm bg-nero-sidebar p-3 rounded-lg border border-nero-border whitespace-pre-wrap">
                                {generatedPrompt}
                            </p>
                            <p className="text-nero-text-muted text-xs mt-2">
                                👆 Copy this prompt and paste it into ChatGPT, Claude, Gemini, or any AI!
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex justify-between items-center p-4 border-t border-nero-border bg-nero-bg/50">
                    <p className="text-nero-text-muted text-xs">
                        🎭 Nero curates code, it doesn't generate it
                    </p>
                    <div className="flex gap-2">
                        <button
                            onClick={() => { setTranscript(''); setGeneratedPrompt('') }}
                            className="px-4 py-2 text-nero-text-muted hover:text-white transition-colors text-sm"
                        >
                            Reset
                        </button>
                        {generatedPrompt && (
                            <button
                                onClick={usePrompt}
                                className="px-4 py-2 bg-nero-accent text-white rounded-lg text-sm hover:bg-nero-accent-hover transition-colors"
                            >
                                Use in Chat
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

/**
 * Convert natural language description into a structured prompt
 * for use with other AI tools
 */
function convertToPrompt(vibeDescription: string): string {
    const description = vibeDescription.trim().toLowerCase()

    // Detect what kind of code the user is looking for
    let codeType = 'code'
    let language = ''
    let framework = ''

    if (description.includes('react')) { framework = 'React'; language = 'TypeScript' }
    else if (description.includes('vue')) { framework = 'Vue'; language = 'TypeScript' }
    else if (description.includes('python')) { language = 'Python' }
    else if (description.includes('rust')) { language = 'Rust' }
    else if (description.includes('api') || description.includes('backend')) { codeType = 'API' }
    else if (description.includes('component')) { codeType = 'component' }
    else if (description.includes('function')) { codeType = 'function' }

    // Build a structured prompt
    let prompt = `Write ${language ? language + ' ' : ''}${codeType}`
    if (framework) prompt += ` using ${framework}`
    prompt += ` that ${vibeDescription.trim()}`

    prompt += `

Requirements:
- Include all necessary imports
- Add TypeScript types if applicable
- Follow best practices
- Make it production-ready

Please provide the complete, working code.`

    return prompt
}
