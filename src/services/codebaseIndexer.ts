/**
 * Codebase Indexer Service
 * Deep codebase indexing for intelligent code understanding
 * Similar to Cursor's deep indexing / Windsurf's Cascade
 */

export interface Symbol {
    name: string
    type: 'function' | 'class' | 'variable' | 'interface' | 'type' | 'constant' | 'import' | 'export'
    file: string
    line: number
    endLine?: number
    signature?: string
    docstring?: string
    references: string[]
}

export interface FileIndex {
    path: string
    language: string
    symbols: Symbol[]
    imports: ImportInfo[]
    exports: ExportInfo[]
    dependencies: string[]
    lastModified: number
}

export interface ImportInfo {
    source: string
    specifiers: string[]
    line: number
}

export interface ExportInfo {
    name: string
    type: 'named' | 'default' | 'all'
    line: number
}

export interface CodebaseIndex {
    files: Map<string, FileIndex>
    symbolTable: Map<string, Symbol[]>
    dependencyGraph: Map<string, string[]>
    lastIndexed: number
}

let globalIndex: CodebaseIndex | null = null

/**
 * Index a single file
 */
export function indexFile(path: string, content: string): FileIndex {
    const language = detectLanguage(path)
    const symbols: Symbol[] = []
    const imports: ImportInfo[] = []
    const exports: ExportInfo[] = []
    const lines = content.split('\n')

    // Extract based on language
    if (['typescript', 'javascript', 'tsx', 'jsx'].includes(language)) {
        extractJSSymbols(lines, path, symbols, imports, exports)
    } else if (language === 'python') {
        extractPythonSymbols(lines, path, symbols, imports, exports)
    } else if (language === 'rust') {
        extractRustSymbols(lines, path, symbols, imports, exports)
    }

    return {
        path,
        language,
        symbols,
        imports,
        exports,
        dependencies: imports.map(i => i.source),
        lastModified: Date.now()
    }
}

/**
 * Index entire codebase
 */
export function indexCodebase(files: Map<string, string>): CodebaseIndex {
    const index: CodebaseIndex = {
        files: new Map(),
        symbolTable: new Map(),
        dependencyGraph: new Map(),
        lastIndexed: Date.now()
    }

    // Index each file
    files.forEach((content, path) => {
        if (shouldIndexFile(path)) {
            const fileIndex = indexFile(path, content)
            index.files.set(path, fileIndex)

            // Add to symbol table
            fileIndex.symbols.forEach(symbol => {
                const existing = index.symbolTable.get(symbol.name) || []
                existing.push(symbol)
                index.symbolTable.set(symbol.name, existing)
            })

            // Build dependency graph
            index.dependencyGraph.set(path, fileIndex.dependencies)
        }
    })

    // Resolve references
    resolveReferences(index)

    globalIndex = index
    return index
}

/**
 * Get current index
 */
export function getIndex(): CodebaseIndex | null {
    return globalIndex
}

/**
 * Find symbol by name
 */
export function findSymbol(name: string): Symbol[] {
    if (!globalIndex) return []
    return globalIndex.symbolTable.get(name) || []
}

/**
 * Find all references to a symbol
 */
export function findReferences(symbolName: string): Array<{ file: string; line: number }> {
    if (!globalIndex) return []

    const references: Array<{ file: string; line: number }> = []

    globalIndex.files.forEach((fileIndex, path) => {
        const lines = fileIndex.symbols.map(s => s.line)
        // This is simplified - real implementation would search content
        if (fileIndex.symbols.some(s => s.name === symbolName)) {
            references.push({ file: path, line: lines[0] || 1 })
        }
    })

    return references
}

/**
 * Get files that depend on a given file
 */
export function findDependents(filePath: string): string[] {
    if (!globalIndex) return []

    const dependents: string[] = []

    globalIndex.dependencyGraph.forEach((deps, file) => {
        if (deps.some(d => d.includes(extractFileName(filePath)))) {
            dependents.push(file)
        }
    })

    return dependents
}

/**
 * Get files that a given file depends on
 */
export function findDependencies(filePath: string): string[] {
    if (!globalIndex) return []
    return globalIndex.dependencyGraph.get(filePath) || []
}

/**
 * Get context for AI prompts - symbols around a line
 */
export function getContextForLine(filePath: string, line: number, radius: number = 5): string {
    if (!globalIndex) return ''

    const fileIndex = globalIndex.files.get(filePath)
    if (!fileIndex) return ''

    // Find relevant symbols
    const nearbySymbols = fileIndex.symbols.filter(s =>
        Math.abs((s.line || 0) - line) <= radius * 10
    )

    let context = `File: ${filePath}\n\n`
    context += `Nearby symbols:\n`
    nearbySymbols.forEach(s => {
        context += `- ${s.type} ${s.name}${s.signature ? `: ${s.signature}` : ''}\n`
    })

    context += `\nImports:\n`
    fileIndex.imports.forEach(i => {
        context += `- from "${i.source}": ${i.specifiers.join(', ')}\n`
    })

    return context
}

// Helper functions

function detectLanguage(path: string): string {
    const ext = path.split('.').pop()?.toLowerCase() || ''
    const langMap: Record<string, string> = {
        'ts': 'typescript',
        'tsx': 'tsx',
        'js': 'javascript',
        'jsx': 'jsx',
        'py': 'python',
        'rs': 'rust',
        'go': 'go',
        'java': 'java',
        'css': 'css',
        'html': 'html',
        'json': 'json',
        'md': 'markdown'
    }
    return langMap[ext] || 'unknown'
}

function shouldIndexFile(path: string): boolean {
    const ignoredDirs = ['node_modules', '.git', 'dist', 'build', '.next', 'target']
    const indexableExts = ['.ts', '.tsx', '.js', '.jsx', '.py', '.rs', '.go', '.java']

    if (ignoredDirs.some(d => path.includes(d))) return false
    if (!indexableExts.some(e => path.endsWith(e))) return false

    return true
}

function extractFileName(path: string): string {
    return path.split('/').pop()?.replace(/\.\w+$/, '') || path
}

function extractJSSymbols(
    lines: string[],
    filePath: string,
    symbols: Symbol[],
    imports: ImportInfo[],
    exports: ExportInfo[]
): void {
    lines.forEach((line, idx) => {
        const lineNum = idx + 1

        // Imports
        const importMatch = line.match(/import\s+(?:\{([^}]+)\}|(\w+))\s+from\s+['"]([^'"]+)['"]/)
        if (importMatch) {
            const specifiers = (importMatch[1] || importMatch[2]).split(',').map(s => s.trim())
            imports.push({ source: importMatch[3], specifiers, line: lineNum })
        }

        // Function declarations
        const funcMatch = line.match(/(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)/)
        if (funcMatch) {
            symbols.push({
                name: funcMatch[1],
                type: 'function',
                file: filePath,
                line: lineNum,
                signature: `(${funcMatch[2]})`,
                references: []
            })
        }

        // Arrow functions
        const arrowMatch = line.match(/(?:export\s+)?(?:const|let)\s+(\w+)\s*=\s*(?:async\s+)?\([^)]*\)\s*=>/)
        if (arrowMatch) {
            symbols.push({
                name: arrowMatch[1],
                type: 'function',
                file: filePath,
                line: lineNum,
                references: []
            })
        }

        // Classes
        const classMatch = line.match(/(?:export\s+)?class\s+(\w+)/)
        if (classMatch) {
            symbols.push({
                name: classMatch[1],
                type: 'class',
                file: filePath,
                line: lineNum,
                references: []
            })
        }

        // Interfaces
        const interfaceMatch = line.match(/(?:export\s+)?interface\s+(\w+)/)
        if (interfaceMatch) {
            symbols.push({
                name: interfaceMatch[1],
                type: 'interface',
                file: filePath,
                line: lineNum,
                references: []
            })
        }

        // Type aliases
        const typeMatch = line.match(/(?:export\s+)?type\s+(\w+)\s*=/)
        if (typeMatch) {
            symbols.push({
                name: typeMatch[1],
                type: 'type',
                file: filePath,
                line: lineNum,
                references: []
            })
        }

        // Exports
        if (line.includes('export default')) {
            const match = line.match(/export\s+default\s+(\w+)/)
            if (match) {
                exports.push({ name: match[1], type: 'default', line: lineNum })
            }
        } else if (line.startsWith('export ')) {
            exports.push({ name: 'named', type: 'named', line: lineNum })
        }
    })
}

function extractPythonSymbols(
    lines: string[],
    filePath: string,
    symbols: Symbol[],
    imports: ImportInfo[],
    _exports: ExportInfo[]
): void {
    lines.forEach((line, idx) => {
        const lineNum = idx + 1

        // Imports
        const importMatch = line.match(/(?:from\s+(\S+)\s+)?import\s+(.+)/)
        if (importMatch) {
            const source = importMatch[1] || ''
            const specifiers = importMatch[2].split(',').map(s => s.trim().split(' ')[0])
            imports.push({ source, specifiers, line: lineNum })
        }

        // Functions
        const funcMatch = line.match(/^(?:async\s+)?def\s+(\w+)\s*\(([^)]*)\)/)
        if (funcMatch) {
            symbols.push({
                name: funcMatch[1],
                type: 'function',
                file: filePath,
                line: lineNum,
                signature: `(${funcMatch[2]})`,
                references: []
            })
        }

        // Classes
        const classMatch = line.match(/^class\s+(\w+)/)
        if (classMatch) {
            symbols.push({
                name: classMatch[1],
                type: 'class',
                file: filePath,
                line: lineNum,
                references: []
            })
        }
    })
}

function extractRustSymbols(
    lines: string[],
    filePath: string,
    symbols: Symbol[],
    imports: ImportInfo[],
    _exports: ExportInfo[]
): void {
    lines.forEach((line, idx) => {
        const lineNum = idx + 1

        // Use statements
        const useMatch = line.match(/use\s+(.+);/)
        if (useMatch) {
            imports.push({ source: useMatch[1], specifiers: [], line: lineNum })
        }

        // Functions
        const funcMatch = line.match(/(?:pub\s+)?(?:async\s+)?fn\s+(\w+)\s*\(([^)]*)\)/)
        if (funcMatch) {
            symbols.push({
                name: funcMatch[1],
                type: 'function',
                file: filePath,
                line: lineNum,
                signature: `(${funcMatch[2]})`,
                references: []
            })
        }

        // Structs
        const structMatch = line.match(/(?:pub\s+)?struct\s+(\w+)/)
        if (structMatch) {
            symbols.push({
                name: structMatch[1],
                type: 'class',
                file: filePath,
                line: lineNum,
                references: []
            })
        }
    })
}

function resolveReferences(index: CodebaseIndex): void {
    // Build reference map by searching for symbol usage
    index.files.forEach((fileIndex) => {
        fileIndex.symbols.forEach(symbol => {
            // Find references in other files
            index.files.forEach((otherFile, path) => {
                if (path !== symbol.file) {
                    // Check if this file imports or uses the symbol
                    const usesSymbol = otherFile.imports.some(i =>
                        i.specifiers.includes(symbol.name)
                    )
                    if (usesSymbol) {
                        symbol.references.push(path)
                    }
                }
            })
        })
    })
}
