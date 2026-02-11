/**
 * Search Service
 * Search across all project files
 */

export interface SearchResult {
    filePath: string
    line: number
    column: number
    match: string
    context: string
    language: string
}

export interface SearchOptions {
    caseSensitive?: boolean
    wholeWord?: boolean
    regex?: boolean
    filePattern?: string
    maxResults?: number
}

// Search across multiple files
export function searchFiles(
    files: Map<string, string>,
    query: string,
    options: SearchOptions = {}
): SearchResult[] {
    const results: SearchResult[] = []
    const maxResults = options.maxResults || 100

    if (!query.trim()) {
        return results
    }

    // Build regex
    let pattern: RegExp
    try {
        let regexStr = options.regex ? query : escapeRegex(query)

        if (options.wholeWord) {
            regexStr = `\\b${regexStr}\\b`
        }

        pattern = new RegExp(regexStr, options.caseSensitive ? 'g' : 'gi')
    } catch {
        // Invalid regex, treat as literal
        pattern = new RegExp(escapeRegex(query), options.caseSensitive ? 'g' : 'gi')
    }

    // Filter files by pattern if specified
    const filesToSearch = options.filePattern
        ? filterFilesByPattern(files, options.filePattern)
        : files

    // Search each file
    for (const [filePath, content] of filesToSearch) {
        if (results.length >= maxResults) break

        const lines = content.split('\n')

        for (let i = 0; i < lines.length; i++) {
            if (results.length >= maxResults) break

            const line = lines[i]
            let match: RegExpExecArray | null

            // Reset regex for each line
            pattern.lastIndex = 0

            while ((match = pattern.exec(line)) !== null) {
                if (results.length >= maxResults) break

                // Get context (surrounding text)
                const start = Math.max(0, match.index - 30)
                const end = Math.min(line.length, match.index + match[0].length + 30)
                let context = line.substring(start, end)

                if (start > 0) context = '...' + context
                if (end < line.length) context = context + '...'

                results.push({
                    filePath,
                    line: i + 1,
                    column: match.index + 1,
                    match: match[0],
                    context: context.trim(),
                    language: getLanguageFromPath(filePath),
                })

                // Prevent infinite loop for zero-length matches
                if (match[0].length === 0) break
            }
        }
    }

    return results
}

// Find and replace across files
export function replaceInFiles(
    files: Map<string, string>,
    query: string,
    replacement: string,
    options: SearchOptions = {}
): Map<string, string> {
    const updatedFiles = new Map<string, string>()

    // Build regex
    let pattern: RegExp
    try {
        let regexStr = options.regex ? query : escapeRegex(query)

        if (options.wholeWord) {
            regexStr = `\\b${regexStr}\\b`
        }

        pattern = new RegExp(regexStr, options.caseSensitive ? 'g' : 'gi')
    } catch {
        pattern = new RegExp(escapeRegex(query), options.caseSensitive ? 'g' : 'gi')
    }

    // Filter files
    const filesToSearch = options.filePattern
        ? filterFilesByPattern(files, options.filePattern)
        : files

    // Replace in each file
    for (const [filePath, content] of filesToSearch) {
        const newContent = content.replace(pattern, replacement)

        if (newContent !== content) {
            updatedFiles.set(filePath, newContent)
        }
    }

    return updatedFiles
}

// Count occurrences in files
export function countOccurrences(
    files: Map<string, string>,
    query: string,
    options: SearchOptions = {}
): { total: number; byFile: Map<string, number> } {
    const byFile = new Map<string, number>()
    let total = 0

    // Build regex
    let pattern: RegExp
    try {
        let regexStr = options.regex ? query : escapeRegex(query)
        if (options.wholeWord) regexStr = `\\b${regexStr}\\b`
        pattern = new RegExp(regexStr, options.caseSensitive ? 'g' : 'gi')
    } catch {
        pattern = new RegExp(escapeRegex(query), options.caseSensitive ? 'g' : 'gi')
    }

    const filesToSearch = options.filePattern
        ? filterFilesByPattern(files, options.filePattern)
        : files

    for (const [filePath, content] of filesToSearch) {
        const matches = content.match(pattern)
        const count = matches ? matches.length : 0

        if (count > 0) {
            byFile.set(filePath, count)
            total += count
        }
    }

    return { total, byFile }
}

// Helper: Escape regex special characters
function escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Helper: Filter files by glob pattern
function filterFilesByPattern(
    files: Map<string, string>,
    pattern: string
): Map<string, string> {
    const filtered = new Map<string, string>()

    // Simple glob matching (supports * and **)
    const regexStr = pattern
        .replace(/\./g, '\\.')
        .replace(/\*\*/g, '.*')
        .replace(/\*/g, '[^/]*')
        .replace(/\?/g, '.')

    const regex = new RegExp(`^${regexStr}$`)

    for (const [filePath, content] of files) {
        if (regex.test(filePath)) {
            filtered.set(filePath, content)
        }
    }

    return filtered
}

// Helper: Get language from file path
function getLanguageFromPath(path: string): string {
    const ext = path.split('.').pop()?.toLowerCase() || ''

    const langMap: Record<string, string> = {
        ts: 'typescript',
        tsx: 'tsx',
        js: 'javascript',
        jsx: 'jsx',
        py: 'python',
        rs: 'rust',
        go: 'go',
        java: 'java',
        kt: 'kotlin',
        swift: 'swift',
        rb: 'ruby',
        php: 'php',
        css: 'css',
        scss: 'scss',
        html: 'html',
        json: 'json',
        md: 'markdown',
        yaml: 'yaml',
        yml: 'yaml',
        sql: 'sql',
        sh: 'bash',
    }

    return langMap[ext] || 'text'
}
