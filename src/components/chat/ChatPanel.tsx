import { useState, useRef, useEffect, useCallback } from 'react'
import {
    Send,
    Sparkles,
    Code,
    FolderPlus,
    FileCode,
    CheckCircle2,
    Bot,
    User,
    Edit3,
    X,
    FilePlus,
    FileText
} from 'lucide-react'
import { useEditorStore } from '../../stores/editorStore'
import { analyzeCode, isCode as detectCode } from '../../services/codeAnalysis'
import { chat as aiChat, ChatMessage as AIChatMessage } from '../../services/aiService'
import { useAirLLMStore } from '../../stores/airllmStore'
import { curateWithAirLLM } from '../../services/airllmService'
import { useProjectStore } from '../../stores/projectStore'

interface Project {
    id: string
    name: string
    description: string
    createdAt: Date
}

interface CodeBlock {
    language: string
    code: string
    suggestedPath?: string
}

interface Message {
    id: string
    role: 'user' | 'assistant'
    content: string
    timestamp: Date
    codeBlock?: CodeBlock
    pendingPlacement?: boolean
}

interface ChatPanelProps {
    project: Project | null
}

const WELCOME_MESSAGES: Message[] = [
    {
        id: 'welcome-1',
        role: 'assistant',
        content: "Hi! I'm Nero, your AI project builder. 👋\n\nI'm powered by Gemini AI. Tell me what you're building and I'll help you:\n\n• Generate code for your project\n• Organize and place code files\n• Answer questions about coding\n\nWhat are you working on?",
        timestamp: new Date(),
    }
]

export default function ChatPanel({ project: _project }: ChatPanelProps) {
    const [messages, setMessages] = useState<Message[]>(WELCOME_MESSAGES)
    const [input, setInput] = useState('')
    const [isTyping, setIsTyping] = useState(false)
    const [codeMode, setCodeMode] = useState(false)
    const [editingPath, setEditingPath] = useState<{ messageId: string; path: string } | null>(null)
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    const { openFile, updateFileContent: updateEditorFile, openFiles } = useEditorStore()
    const { getFile, updateFile: updateProjectFile, addFile, activeProjectId } = useProjectStore()

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto'
            textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px'
        }
    }, [input])

    const checkFileExists = useCallback((path: string) => {
        if (!activeProjectId) return false
        return !!getFile(activeProjectId, path)
    }, [activeProjectId, getFile])

    const handlePlaceCode = useCallback((message: Message, mode: 'overwrite' | 'append' = 'overwrite') => {
        if (!message.codeBlock?.suggestedPath || !message.codeBlock?.code) return
        if (!activeProjectId) return

        const path = message.codeBlock.suggestedPath
        const code = message.codeBlock.code
        const parts = path.split('/')
        const fileName = parts[parts.length - 1]

        // 1. Check if file exists in project
        const existingFile = getFile(activeProjectId, path)

        let finalContent = code
        const isAppend = mode === 'append' && existingFile

        if (isAppend) {
            // Append to existing content
            // Try to get content from editor if open, else from project store
            const openDoc = openFiles.find(f => f.path === path)

            const currentContent = openDoc?.content || existingFile?.content || ''
            finalContent = currentContent + '\n\n' + code
        }

        // 2. Open/Update in Editor
        const openDoc = openFiles.find(f => f.path === path)
        if (openDoc) {
            updateEditorFile(openDoc.id, finalContent)
            // Focus the file
            openFile({
                name: fileName,
                path: path,
                content: finalContent, // redundant but safe
                language: message.codeBlock.language,
            })
        } else {
            openFile({
                name: fileName,
                path: path,
                content: finalContent,
                language: message.codeBlock.language,
            })
        }

        // 3. Persist to Project Store (and disk backend if hooked up)
        if (existingFile) {
            updateProjectFile(activeProjectId, existingFile.id, finalContent)
        } else {
            addFile(activeProjectId, {
                name: fileName,
                path: path,
                content: finalContent,
                type: 'file',
                language: message.codeBlock.language
            })
        }

        setMessages(prev => prev.map(m =>
            m.id === message.id
                ? { ...m, pendingPlacement: false }
                : m
        ))

        const actionText = isAppend ? 'Appended to' : existingFile ? 'Updated' : 'Created'

        const confirmMessage: Message = {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: `✅ ${actionText} **${path}**\n\nThe file is now open in the editor.`,
            timestamp: new Date(),
        }
        setMessages(prev => [...prev, confirmMessage])
    }, [openFile, activeProjectId, getFile, updateProjectFile, addFile, openFiles])

    const handleUpdatePath = useCallback((messageId: string, newPath: string) => {
        setMessages(prev => prev.map(m =>
            m.id === messageId && m.codeBlock
                ? { ...m, codeBlock: { ...m.codeBlock, suggestedPath: newPath } }
                : m
        ))
        setEditingPath(null)
    }, [])

    const handleSend = async () => {
        if (!input.trim()) return

        const inputIsCode = detectCode(input)

        let codeBlock: CodeBlock | undefined
        if (inputIsCode) {
            const analysis = analyzeCode(input)
            codeBlock = {
                language: analysis.language,
                code: input,
                suggestedPath: analysis.suggestedPath,
            }
        }

        const userMessage: Message = {
            id: crypto.randomUUID(),
            role: 'user',
            content: input,
            timestamp: new Date(),
            codeBlock,
        }

        setMessages(prev => [...prev, userMessage])
        setInput('')
        setIsTyping(true)

        // Handle code paste locally
        if (inputIsCode && codeBlock) {
            const analysis = analyzeCode(input)
            const response: Message = {
                id: crypto.randomUUID(),
                role: 'assistant',
                content: `I detected **${analysis.language.toUpperCase()}** code! 🎯\n\nThis looks like a **${analysis.description}**.\n\nI'll place it at:\n\n📁 \`${codeBlock.suggestedPath}\`\n\nClick "Place here" to confirm, or edit the path.`,
                timestamp: new Date(),
                codeBlock: {
                    ...codeBlock,
                    suggestedPath: codeBlock.suggestedPath,
                },
                pendingPlacement: true,
            }
            setMessages(prev => [...prev, response])
            setIsTyping(false)
            return
        }

        // Check if AirLLM is enabled
        const { enabled: airLLMEnabled, installed: airLLMInstalled } = useAirLLMStore.getState()

        // Helper to get file structure context
        let fileStructure = ''
        const project = useProjectStore.getState().getActiveProject()
        if (project) {
            const formatFiles = (files: any[], prefix = ''): string => {
                return files.map(file => {
                    const line = `${prefix}${file.name}${file.type === 'folder' ? '/' : ''}`
                    if (file.children?.length) {
                        return `${line}\n${formatFiles(file.children, prefix + '  ')}`
                    }
                    return line
                }).join('\n')
            }
            fileStructure = formatFiles(project.files)
        }

        // Helper to get active file context
        const { openFiles, activeFileId } = useEditorStore.getState()
        const activeFile = openFiles.find(f => f.id === activeFileId)
        const activeFileContext = activeFile ? `\n\nActive File (${activeFile.name}):\n\`\`\`${activeFile.language}\n${activeFile.content}\n\`\`\`` : ''

        if (airLLMEnabled) {
            try {
                const requestInput = {
                    vision: input,
                    code: (codeBlock ? codeBlock.code : "") + activeFileContext
                }

                const result = await curateWithAirLLM(requestInput)

                if (result.success && result.result) {
                    let content = result.result.summary || "Here is what I generated:"
                    const generatedFiles = result.result.files || []
                    let firstCodeBlock: CodeBlock | undefined

                    if (generatedFiles.length > 0) {
                        const file = generatedFiles[0]
                        const language = file.path.split('.').pop() || 'typescript'
                        firstCodeBlock = {
                            language,
                            code: file.content,
                            suggestedPath: file.path
                        }
                    }

                    const response: Message = {
                        id: crypto.randomUUID(),
                        role: 'assistant',
                        content,
                        timestamp: new Date(),
                        codeBlock: firstCodeBlock,
                        pendingPlacement: !!firstCodeBlock,
                    }
                    setMessages(prev => [...prev, response])
                } else {
                    throw new Error(result.error || "Unknown AirLLM error")
                }
            } catch (error) {
                const errorResponse: Message = {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: `Local Light Brain error: ${(error as Error).message}.`,
                    timestamp: new Date(),
                }
                setMessages(prev => [...prev, errorResponse])
            } finally {
                setIsTyping(false)
            }
            return
        }

        // Cloud AI Logic
        try {
            const chatHistory: AIChatMessage[] = messages
                .filter(m => m.role === 'user' || m.role === 'assistant')
                .slice(-10)
                .map(m => ({ role: m.role, content: m.content }))

            chatHistory.push({ role: 'user', content: input })

            const activeFileContentFormatted = activeFile ? `File: ${activeFile.name}\n${activeFile.content}` : undefined
            const aiResponse = await aiChat(chatHistory, {}, { fileStructure, activeFile: activeFileContentFormatted })

            if (aiResponse.error && (aiResponse.error.includes('quota') || aiResponse.error.includes('rate'))) {
                if (airLLMInstalled) {
                    // Auto-switch to Local logic (simplified here)
                    // ...
                }
            }

            let responseCodeBlock: CodeBlock | undefined
            if (aiResponse.codeBlocks.length > 0) {
                const block = aiResponse.codeBlocks[0]
                responseCodeBlock = {
                    language: block.language,
                    code: block.code,
                    suggestedPath: block.suggestedPath || `src/${block.language === 'tsx' ? 'components' : 'lib'}/Generated.${block.language}`,
                }
            }

            const response: Message = {
                id: crypto.randomUUID(),
                role: 'assistant',
                content: aiResponse.text || 'Here\'s what I came up with:',
                timestamp: new Date(),
                codeBlock: responseCodeBlock,
                pendingPlacement: !!responseCodeBlock,
            }
            setMessages(prev => [...prev, response])
        } catch (error) {
            const errorResponse: Message = {
                id: crypto.randomUUID(),
                role: 'assistant',
                content: `Error: ${(error as Error).message}`,
                timestamp: new Date(),
            }
            setMessages(prev => [...prev, errorResponse])
        } finally {
            setIsTyping(false)
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    return (
        <div className="flex flex-col h-full">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((message) => {
                    const exists = message.codeBlock?.suggestedPath ? checkFileExists(message.codeBlock.suggestedPath) : false

                    return (
                        <div
                            key={message.id}
                            className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''} animate-slide-in`}
                        >
                            <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${message.role === 'assistant'
                                ? 'bg-gradient-to-br from-nero-accent to-indigo-600'
                                : 'bg-nero-border'
                                }`}>
                                {message.role === 'assistant' ? (
                                    <Bot className="w-4 h-4 text-white" />
                                ) : (
                                    <User className="w-4 h-4 text-nero-text-muted" />
                                )}
                            </div>

                            <div className={`flex-1 max-w-[80%] ${message.role === 'user' ? 'text-right' : ''}`}>
                                <div className={`inline-block p-3 rounded-lg ${message.role === 'assistant'
                                    ? 'bg-nero-sidebar text-nero-text'
                                    : 'bg-nero-accent text-white'
                                    }`}>
                                    <div className="prose prose-sm prose-invert max-w-none whitespace-pre-wrap">
                                        {message.content}
                                    </div>
                                </div>

                                {message.codeBlock && message.pendingPlacement && (
                                    <div className="mt-3 p-3 bg-nero-bg rounded-lg border border-nero-border text-left">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <FileCode className="w-4 h-4 text-nero-accent" />
                                                {editingPath?.messageId === message.id ? (
                                                    <input
                                                        type="text"
                                                        value={editingPath.path}
                                                        onChange={(e) => setEditingPath({ ...editingPath, path: e.target.value })}
                                                        onBlur={() => handleUpdatePath(message.id, editingPath.path)}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter') handleUpdatePath(message.id, editingPath.path)
                                                            if (e.key === 'Escape') setEditingPath(null)
                                                        }}
                                                        className="bg-nero-sidebar border border-nero-border rounded px-2 py-0.5 text-sm text-white focus:outline-none focus:border-nero-accent w-full"
                                                        autoFocus
                                                    />
                                                ) : (
                                                    <span className="text-sm text-nero-text font-mono truncate max-w-[200px]" title={message.codeBlock.suggestedPath}>
                                                        {message.codeBlock.suggestedPath}
                                                    </span>
                                                )}
                                            </div>
                                            <button
                                                onClick={() => setEditingPath({ messageId: message.id, path: message.codeBlock!.suggestedPath || '' })}
                                                className="p-1 rounded hover:bg-nero-border"
                                                title="Edit path"
                                            >
                                                <Edit3 className="w-3 h-3 text-nero-text-muted" />
                                            </button>
                                        </div>

                                        <pre className="text-xs text-nero-text-muted bg-nero-sidebar rounded p-2 overflow-x-auto max-h-32 mb-3">
                                            <code>{message.codeBlock.code.slice(0, 500)}{message.codeBlock.code.length > 500 ? '...' : ''}</code>
                                        </pre>

                                        <div className="flex flex-wrap gap-2">
                                            {exists ? (
                                                <>
                                                    <button
                                                        onClick={() => handlePlaceCode(message, 'append')}
                                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-nero-accent hover:bg-nero-accent-hover text-white text-xs rounded transition-colors"
                                                        title="Append to existing file"
                                                    >
                                                        <FilePlus className="w-3.5 h-3.5" />
                                                        Append
                                                    </button>
                                                    <button
                                                        onClick={() => handlePlaceCode(message, 'overwrite')}
                                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs rounded transition-colors"
                                                        title="Overwrite existing file"
                                                    >
                                                        <FileText className="w-3.5 h-3.5" />
                                                        Overwrite
                                                    </button>
                                                </>
                                            ) : (
                                                <button
                                                    onClick={() => handlePlaceCode(message, 'overwrite')} // Overwrite = Create for new
                                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-nero-accent hover:bg-nero-accent-hover text-white text-xs rounded transition-colors"
                                                >
                                                    <FolderPlus className="w-3.5 h-3.5" />
                                                    Create File
                                                </button>
                                            )}

                                            <button
                                                onClick={() => setMessages(prev => prev.map(m =>
                                                    m.id === message.id ? { ...m, pendingPlacement: false } : m
                                                ))}
                                                className="flex items-center gap-1.5 px-3 py-1.5 bg-nero-border hover:bg-nero-text-muted/20 text-nero-text text-xs rounded transition-colors ml-auto"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                                Dismiss
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {message.codeBlock && !message.pendingPlacement && (
                                    <div className="mt-2 flex items-center gap-1.5 text-green-400 text-xs">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Placed at {message.codeBlock.suggestedPath}
                                    </div>
                                )}
                            </div>
                        </div>
                    )
                })}

                {isTyping && (
                    <div className="flex gap-3 animate-slide-in">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-nero-accent to-indigo-600 flex items-center justify-center">
                            <Bot className="w-4 h-4 text-white" />
                        </div>
                        <div className="bg-nero-sidebar p-3 rounded-lg">
                            <div className="flex gap-1">
                                <span className="w-2 h-2 bg-nero-text-muted rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                <span className="w-2 h-2 bg-nero-text-muted rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                <span className="w-2 h-2 bg-nero-text-muted rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input Area (Same as before) */}
            <div className="p-4 border-t border-nero-border">
                <div className="flex items-end gap-2">
                    <button
                        onClick={() => setCodeMode(!codeMode)}
                        className={`p-2 rounded transition-colors ${codeMode
                            ? 'bg-nero-accent text-white'
                            : 'bg-nero-sidebar text-nero-text-muted hover:text-white'
                            }`}
                        title="Toggle code mode"
                    >
                        <Code className="w-4 h-4" />
                    </button>

                    <div className="flex-1 relative">
                        <textarea
                            ref={textareaRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder={codeMode ? 'Paste code here...' : 'Ask me to generate code or paste existing code...'}
                            rows={1}
                            className="w-full px-4 py-2.5 bg-nero-sidebar border border-nero-border rounded-lg text-white placeholder-nero-text-muted resize-none focus:outline-none focus:border-nero-accent transition-colors"
                        />
                    </div>

                    <button
                        onClick={handleSend}
                        disabled={!input.trim() || isTyping}
                        className="p-2.5 bg-nero-accent hover:bg-nero-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                    >
                        {isTyping ? (
                            <Sparkles className="w-4 h-4 animate-pulse" />
                        ) : (
                            <Send className="w-4 h-4" />
                        )}
                    </button>
                </div>

                <p className="mt-2 text-xs text-nero-text-muted text-center">
                    Powered by Gemini AI • Press Enter to send, Shift+Enter for new line
                </p>
            </div>
        </div>
    )
}
