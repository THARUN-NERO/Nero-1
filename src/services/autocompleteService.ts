/**
 * Smart Autocomplete Service
 * Context-aware code suggestions without generating new code
 * Suggests snippets from existing project files and pasted code
 */

import { getIndex, findSymbol } from './codebaseIndexer'

export interface CompletionItem {
    label: string
    kind: 'function' | 'class' | 'variable' | 'interface' | 'import' | 'snippet'
    detail?: string
    documentation?: string
    insertText: string
    source: string // Where this came from
}

export interface CompletionContext {
    line: string
    column: number
    filePath: string
    language: string
    prefix: string // Text before cursor on current line
}

/**
 * Get completions for current context
 * This suggests existing code from the project, NOT new AI-generated code
 */
export function getCompletions(context: CompletionContext): CompletionItem[] {
    const completions: CompletionItem[] = []
    const prefix = context.prefix.trim().toLowerCase()

    if (!prefix) return completions

    const index = getIndex()
    if (!index) return completions

    // 1. Suggest symbols from the codebase
    index.symbolTable.forEach((symbols, name) => {
        if (name.toLowerCase().startsWith(prefix)) {
            const symbol = symbols[0]
            completions.push({
                label: name,
                kind: symbol.type === 'function' ? 'function' :
                    symbol.type === 'class' ? 'class' :
                        symbol.type === 'interface' ? 'interface' : 'variable',
                detail: symbol.signature || symbol.type,
                documentation: `From: ${symbol.file}`,
                insertText: name,
                source: symbol.file
            })
        }
    })

    // 2. Suggest imports based on what's available
    index.files.forEach((fileIndex, path) => {
        if (path === context.filePath) return

        fileIndex.exports.forEach(exp => {
            if (exp.name.toLowerCase().startsWith(prefix)) {
                const relativePath = getRelativePath(context.filePath, path)
                completions.push({
                    label: exp.name,
                    kind: 'import',
                    detail: `Import from ${relativePath}`,
                    insertText: `import { ${exp.name} } from '${relativePath}'`,
                    source: path
                })
            }
        })
    })

    // 3. Return top 10 most relevant
    return completions.slice(0, 10)
}

/**
 * Get import suggestions for a symbol
 */
export function getImportSuggestion(symbolName: string, currentFile: string): string | null {
    const symbols = findSymbol(symbolName)
    if (symbols.length === 0) return null

    const symbol = symbols[0]
    const relativePath = getRelativePath(currentFile, symbol.file)

    return `import { ${symbolName} } from '${relativePath}'`
}

/**
 * Get common snippets for a language
 * These are templates, not AI-generated code
 */
export function getSnippets(language: string): CompletionItem[] {
    const snippets: CompletionItem[] = []

    if (language === 'typescript' || language === 'tsx') {
        snippets.push(
            {
                label: 'usestate',
                kind: 'snippet',
                detail: 'React useState hook',
                insertText: 'const [${1:state}, set${1/(.*)/${1:/capitalize}/}] = useState(${2:initial})',
                source: 'snippet'
            },
            {
                label: 'useeffect',
                kind: 'snippet',
                detail: 'React useEffect hook',
                insertText: 'useEffect(() => {\n  ${1}\n}, [${2}])',
                source: 'snippet'
            },
            {
                label: 'interface',
                kind: 'snippet',
                detail: 'TypeScript interface',
                insertText: 'interface ${1:Name} {\n  ${2}\n}',
                source: 'snippet'
            },
            {
                label: 'asyncfn',
                kind: 'snippet',
                detail: 'Async function',
                insertText: 'async function ${1:name}(${2:params}): Promise<${3:void}> {\n  ${4}\n}',
                source: 'snippet'
            }
        )
    }

    if (language === 'python') {
        snippets.push(
            {
                label: 'def',
                kind: 'snippet',
                detail: 'Function definition',
                insertText: 'def ${1:name}(${2:params}):\n    ${3:pass}',
                source: 'snippet'
            },
            {
                label: 'class',
                kind: 'snippet',
                detail: 'Class definition',
                insertText: 'class ${1:Name}:\n    def __init__(self${2}):\n        ${3:pass}',
                source: 'snippet'
            }
        )
    }

    return snippets
}

/**
 * Calculate relative path between two files
 */
function getRelativePath(from: string, to: string): string {
    const fromParts = from.split('/').slice(0, -1)
    const toParts = to.split('/')

    // Remove common prefix
    let i = 0
    while (i < fromParts.length && i < toParts.length && fromParts[i] === toParts[i]) {
        i++
    }

    // Build relative path
    const ups = fromParts.length - i
    const remaining = toParts.slice(i)

    let relativePath = ''
    if (ups === 0) {
        relativePath = './'
    } else {
        relativePath = '../'.repeat(ups)
    }

    relativePath += remaining.join('/')

    // Remove extension
    return relativePath.replace(/\.(ts|tsx|js|jsx)$/, '')
}

/**
 * Check if we should trigger autocomplete
 */
export function shouldTriggerCompletion(char: string, context: CompletionContext): boolean {
    // Trigger on dot, letters, or after import
    if (char === '.') return true
    if (/[a-zA-Z]/.test(char)) return context.prefix.length >= 2
    if (context.line.includes('import')) return true

    return false
}
