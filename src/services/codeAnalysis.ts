/**
 * Code Analysis Service
 * Provides local code analysis when Tauri is not available
 */

export interface LocalCodeAnalysis {
    language: string
    description: string
    suggestedPath: string
    imports: string[]
    exports: string[]
}

const CODE_PATTERNS = {
    typescript: [
        /^import\s/m,
        /^export\s/m,
        /:\s*string/,
        /:\s*number/,
        /interface\s+\w+/,
        /type\s+\w+\s*=/,
    ],
    react: [
        /import\s+.*React/,
        /useState/,
        /useEffect/,
        /useCallback/,
        /<[A-Z][a-zA-Z]*[\s/>]/,
        /className=/,
    ],
    python: [
        /^def\s+\w+/m,
        /^class\s+\w+/m,
        /^import\s+\w+/m,
        /^from\s+\w+\s+import/m,
    ],
    go: [
        /^package\s+\w+/m,
        /^func\s+/m,
        /fmt\./,
    ],
    rust: [
        /^fn\s+\w+/m,
        /^pub\s+fn/m,
        /^impl\s+/m,
        /let\s+mut/,
    ],
}

export function detectLanguage(code: string): string {
    // Check for React patterns first (more specific)
    if (CODE_PATTERNS.react.some(p => p.test(code))) {
        return 'tsx'
    }

    // TypeScript
    if (CODE_PATTERNS.typescript.some(p => p.test(code))) {
        if (/<[A-Z]/.test(code)) return 'tsx'
        return 'typescript'
    }

    // Python
    if (CODE_PATTERNS.python.some(p => p.test(code))) {
        return 'python'
    }

    // Go
    if (CODE_PATTERNS.go.some(p => p.test(code))) {
        return 'go'
    }

    // Rust
    if (CODE_PATTERNS.rust.some(p => p.test(code))) {
        return 'rust'
    }

    // Default to JavaScript
    if (/function\s|const\s|let\s|var\s|=>/m.test(code)) {
        return 'javascript'
    }

    return 'text'
}

export function detectCodeType(code: string, language: string): string {
    // React component - check for JSX patterns (both uppercase and lowercase elements)
    // Also check for common React patterns like className, onClick, return statements with JSX
    const hasJsx = /<[a-zA-Z][\w-]*[\s/>]/.test(code) && (/<\/[a-zA-Z]/.test(code) || /\/\s*>/.test(code))
    const isReactLang = language === 'tsx' || language === 'jsx'
    const hasReactPatterns = /className=|onClick=|onChange=|onSubmit=/.test(code)

    if (isReactLang && (hasJsx || hasReactPatterns)) {
        // Check if it's a component (function returning JSX)
        const isExportedFunction = /export\s+(default\s+)?function\s+[A-Z]/.test(code) ||
            /export\s+(default\s+)?const\s+[A-Z]/.test(code) ||
            /function\s+[A-Z]\w*\s*\(/.test(code)
        if (isExportedFunction || hasJsx) {
            return 'component'
        }
    }

    // Hook
    if (/export\s+(function|const)\s+use[A-Z]/.test(code)) {
        return 'hook'
    }

    // API/fetch
    if (/fetch\(|axios\.|\.\s*get\(|\.\s*post\(/.test(code)) {
        return 'api'
    }

    // Types
    if (/^(interface|type)\s+\w+/m.test(code)) {
        return 'types'
    }

    // Test
    if (/describe\(|it\(|test\(|expect\(/.test(code)) {
        return 'test'
    }

    return 'utility'
}

export function extractName(code: string): string {
    // Component/function name
    const patterns = [
        /export\s+default\s+function\s+(\w+)/,
        /export\s+function\s+(\w+)/,
        /export\s+const\s+(\w+)/,
        /function\s+(\w+)/,
        /const\s+(\w+)\s*=/,
        /class\s+(\w+)/,
        /interface\s+(\w+)/,
        /type\s+(\w+)/,
    ]

    for (const pattern of patterns) {
        const match = code.match(pattern)
        if (match?.[1]) {
            return match[1]
        }
    }

    return 'index'
}

export function getFileExtension(language: string): string {
    const extensions: Record<string, string> = {
        typescript: '.ts',
        tsx: '.tsx',
        javascript: '.js',
        jsx: '.jsx',
        python: '.py',
        go: '.go',
        rust: '.rs',
        css: '.css',
        html: '.html',
        json: '.json',
    }
    return extensions[language] || '.txt'
}

export function suggestFilePath(code: string): string {
    const language = detectLanguage(code)
    const codeType = detectCodeType(code, language)
    const name = extractName(code)
    const ext = getFileExtension(language)

    const folders: Record<string, string> = {
        component: 'src/components',
        hook: 'src/hooks',
        api: 'src/lib/api',
        types: 'src/types',
        test: 'src/__tests__',
        utility: 'src/lib',
    }

    const folder = folders[codeType] || 'src'
    return `${folder}/${name}${ext}`
}

export function analyzeCode(code: string): LocalCodeAnalysis {
    const language = detectLanguage(code)
    const codeType = detectCodeType(code, language)
    const name = extractName(code)

    // Extract imports
    const importRegex = /import\s+.*?from\s+['"]([^'"]+)['"]/g
    const imports: string[] = []
    let match
    while ((match = importRegex.exec(code)) !== null) {
        imports.push(match[1])
    }

    // Extract exports
    const exportRegex = /export\s+(?:default\s+)?(?:function|const|class|interface|type)\s+(\w+)/g
    const exports: string[] = []
    while ((match = exportRegex.exec(code)) !== null) {
        exports.push(match[1])
    }

    const descriptions: Record<string, string> = {
        component: 'React component',
        hook: 'custom React hook',
        api: 'API utility',
        types: 'TypeScript types',
        test: 'test file',
        utility: 'utility function',
    }

    return {
        language,
        description: descriptions[codeType] || 'code snippet',
        suggestedPath: suggestFilePath(code),
        imports,
        exports: exports.length > 0 ? exports : [name],
    }
}

export function isCode(text: string): boolean {
    // Check for common code patterns
    const codeIndicators = [
        /^import\s/m,
        /^export\s/m,
        /^const\s/m,
        /^let\s/m,
        /^function\s/m,
        /^class\s/m,
        /^interface\s/m,
        /^type\s/m,
        /=>/,
        /\{\s*\n/,
        /\}\s*$/m,
        /<[A-Z]/,
        /def\s+\w+/,
        /fn\s+\w+/,
        /func\s+\w+/,
    ]

    return codeIndicators.some(pattern => pattern.test(text))
}
