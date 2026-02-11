/**
 * AI Service - Gemini Integration
 * Handles AI-powered code generation and chat
 */

import { chat as providerChat, LLMMessage } from './llmProvider'

export interface ChatMessage {
    role: 'user' | 'assistant' | 'system'
    content: string
}

export interface GenerationConfig {
    temperature?: number
    maxOutputTokens?: number
    topP?: number
    topK?: number
}

export interface AIResponse {
    text: string
    codeBlocks: CodeBlock[]
    error?: string
}

export interface CodeBlock {
    language: string
    code: string
    suggestedPath?: string
}

// System prompts for different contexts
export const SYSTEM_PROMPTS = {
    default: `You are Nero, an AI-powered coding assistant. You help users build applications by:
1. Understanding their requirements
2. Generating high-quality, well-structured code
3. Explaining your decisions and approach
4. Suggesting best practices and improvements

When generating code:
- Use TypeScript by default for web projects
- Follow modern best practices
- Include helpful comments
- Structure code for maintainability

Format code blocks with the language and a suggested file path:
\`\`\`typescript:src/components/Example.tsx
// Your code here
\`\`\``,

    codeReview: `You are a code reviewer. Analyze the provided code and:
1. Identify potential bugs or issues
2. Suggest performance improvements
3. Check for security vulnerabilities
4. Recommend best practices
Be specific and provide examples of improved code.`,

    codeGeneration: `You are a code generator. Based on the user's description:
1. Generate complete, working code
2. Use appropriate file structure
3. Include necessary imports
4. Add comments explaining key parts
Always format code blocks with language and suggested file path.`,
}

// Extract code blocks from AI response
function extractCodeBlocks(text: string): CodeBlock[] {
    const codeBlocks: CodeBlock[] = []
    const regex = /```(\w+)?(?::([^\n]+))?\n([\s\S]*?)```/g
    let match

    while ((match = regex.exec(text)) !== null) {
        codeBlocks.push({
            language: match[1] || 'text',
            suggestedPath: match[2]?.trim(),
            code: match[3].trim(),
        })
    }

    return codeBlocks
}

// Remove code blocks from text for display
function removeCodeBlocks(text: string): string {
    return text.replace(/```[\s\S]*?```/g, '[Code block]').trim()
}

// Chat with AI Provider
export async function chat(
    messages: ChatMessage[],
    _config: GenerationConfig = {},
    projectContext?: { fileStructure?: string; activeFile?: string }
): Promise<AIResponse> {
    try {
        // Add system prompt if not present
        const fullMessages: LLMMessage[] = [...messages]

        let systemContent = SYSTEM_PROMPTS.default

        // Inject Project Context if available
        if (projectContext?.fileStructure) {
            systemContent += `\n\nCurrent Project Structure:\n${projectContext.fileStructure}\n\nWhen creating new files, place them in the appropriate directory based on this structure.`
        }

        if (projectContext?.activeFile) {
            systemContent += `\n\nActive File Content:\n${projectContext.activeFile}\n\nFocus on this file if the user request refers to "this file" or "current code".`
        }

        if (fullMessages[0]?.role !== 'system') {
            fullMessages.unshift({
                role: 'system',
                content: systemContent
            })
        } else {
            // Append to existing system prompt if it exists
            fullMessages[0].content += projectContext?.fileStructure
                ? `\n\nCurrent Project Structure:\n${projectContext.fileStructure}`
                : ''
        }

        const response = await providerChat(fullMessages)

        if (response.error) {
            return {
                text: response.text,
                codeBlocks: [],
                error: response.error
            }
        }

        const codeBlocks = extractCodeBlocks(response.text)

        return {
            text: removeCodeBlocks(response.text),
            codeBlocks,
        }
    } catch (error) {
        return {
            text: `Error: ${(error as Error).message}`,
            codeBlocks: [],
            error: (error as Error).message,
        }
    }
}

// Generate code based on description
export async function generateCode(
    description: string,
    context?: string
): Promise<AIResponse> {
    const messages: ChatMessage[] = [
        { role: 'system', content: SYSTEM_PROMPTS.codeGeneration },
        { role: 'user', content: context ? `Context:\n${context}\n\nRequest:\n${description}` : description },
    ]

    return chat(messages, { temperature: 0.3 })
}

// Review code and suggest improvements
export async function reviewCode(code: string, language: string): Promise<AIResponse> {
    const messages: ChatMessage[] = [
        { role: 'system', content: SYSTEM_PROMPTS.codeReview },
        { role: 'user', content: `Review this ${language} code:\n\n\`\`\`${language}\n${code}\n\`\`\`` },
    ]

    return chat(messages, { temperature: 0.5 })
}

// Explain code
export async function explainCode(code: string, language: string): Promise<AIResponse> {
    const messages: ChatMessage[] = [
        { role: 'user', content: `Explain what this ${language} code does in detail:\n\n\`\`\`${language}\n${code}\n\`\`\`` },
    ]

    return chat(messages, { temperature: 0.3 })
}

// Fix code issues
export async function fixCode(
    code: string,
    issue: string,
    language: string
): Promise<AIResponse> {
    const messages: ChatMessage[] = [
        { role: 'user', content: `Fix this issue in the ${language} code:\n\nIssue: ${issue}\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\`\n\nProvide the corrected code with an explanation.` },
    ]

    return chat(messages, { temperature: 0.2 })
}

// Stream chat is not fully supported by universal provider yet, fallback to single response
export async function* streamChat(
    messages: ChatMessage[],
    config: GenerationConfig = {}
): AsyncGenerator<string, void, unknown> {
    const response = await chat(messages, config)
    if (response.error) {
        yield `Error: ${response.error}`
    } else {
        yield response.text
    }
}
