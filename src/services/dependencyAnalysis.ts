/**
 * Dependency Analysis Service
 * Tracks imports, exports, and dependencies between files
 */

import { detectLanguage } from './codeAnalysis'

export interface DependencyInfo {
    filePath: string
    imports: ImportStatement[]
    exports: ExportStatement[]
    missingDependencies: string[]
    circularDependencies: string[]
}

export interface ImportStatement {
    source: string
    specifiers: string[]
    isDefault: boolean
    isNamespace: boolean
    line: number
}

export interface ExportStatement {
    name: string
    isDefault: boolean
    line: number
}

export interface DependencyGraph {
    files: Map<string, DependencyInfo>
    npmPackages: Set<string>
    missingFiles: Set<string>
}

// Extract imports from code
export function extractImports(code: string, language: string): ImportStatement[] {
    const imports: ImportStatement[] = []
    const lines = code.split('\n')

    if (['typescript', 'tsx', 'javascript', 'jsx'].includes(language)) {
        lines.forEach((line, index) => {
            // Check for default import
            const defaultMatch = /import\s+(\w+)\s+from\s+['"]([^'"]+)['"]/.exec(line)
            if (defaultMatch) {
                imports.push({
                    source: defaultMatch[2],
                    specifiers: [defaultMatch[1]],
                    isDefault: true,
                    isNamespace: false,
                    line: index + 1,
                })
                return
            }

            // Named imports
            const namedMatch = /import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/.exec(line)
            if (namedMatch) {
                const specifiers = namedMatch[1].split(',').map(s => s.trim().split(' as ')[0].trim()).filter(Boolean)
                imports.push({
                    source: namedMatch[2],
                    specifiers,
                    isDefault: false,
                    isNamespace: false,
                    line: index + 1,
                })
                return
            }

            // Namespace import
            const namespaceMatch = /import\s*\*\s*as\s+(\w+)\s+from\s+['"]([^'"]+)['"]/.exec(line)
            if (namespaceMatch) {
                imports.push({
                    source: namespaceMatch[2],
                    specifiers: [namespaceMatch[1]],
                    isDefault: false,
                    isNamespace: true,
                    line: index + 1,
                })
                return
            }

            // Side effect import
            const sideEffectMatch = /import\s+['"]([^'"]+)['"]/.exec(line)
            if (sideEffectMatch && !line.includes('from')) {
                imports.push({
                    source: sideEffectMatch[1],
                    specifiers: [],
                    isDefault: false,
                    isNamespace: false,
                    line: index + 1,
                })
            }
        })
    } else if (language === 'python') {
        lines.forEach((line, index) => {
            // from x import y
            const fromMatch = /from\s+(\S+)\s+import\s+(.+)/.exec(line)
            if (fromMatch) {
                const specifiers = fromMatch[2].split(',').map(s => s.trim().split(' as ')[0].trim()).filter(Boolean)
                imports.push({
                    source: fromMatch[1],
                    specifiers,
                    isDefault: false,
                    isNamespace: false,
                    line: index + 1,
                })
                return
            }

            // import x
            const importMatch = /^import\s+(\S+)/.exec(line)
            if (importMatch) {
                imports.push({
                    source: importMatch[1],
                    specifiers: [importMatch[1]],
                    isDefault: true,
                    isNamespace: false,
                    line: index + 1,
                })
            }
        })
    }

    return imports
}

// Extract exports from code
export function extractExports(code: string, language: string): ExportStatement[] {
    const exports: ExportStatement[] = []
    const lines = code.split('\n')

    if (['typescript', 'tsx', 'javascript', 'jsx'].includes(language)) {
        lines.forEach((line, index) => {
            // export default
            const defaultMatch = /export\s+default\s+(?:function\s+)?(?:class\s+)?(\w+)?/.exec(line)
            if (defaultMatch) {
                exports.push({
                    name: defaultMatch[1] || 'default',
                    isDefault: true,
                    line: index + 1,
                })
                return
            }

            // export { x, y }
            const namedExportMatch = /export\s*\{([^}]+)\}/.exec(line)
            if (namedExportMatch) {
                const names = namedExportMatch[1].split(',').map(s => s.trim().split(' as ')[0].trim())
                names.forEach(name => {
                    exports.push({
                        name,
                        isDefault: false,
                        line: index + 1,
                    })
                })
                return
            }

            // export const/function/class
            const declMatch = /export\s+(?:const|let|var|function|class|interface|type)\s+(\w+)/.exec(line)
            if (declMatch) {
                exports.push({
                    name: declMatch[1],
                    isDefault: false,
                    line: index + 1,
                })
            }
        })
    }

    return exports
}

// Check if import is an npm package
export function isNpmPackage(importSource: string): boolean {
    // Relative imports start with . or /
    if (importSource.startsWith('.') || importSource.startsWith('/')) {
        return false
    }
    // Alias paths like @ or ~
    if (importSource.startsWith('@/') || importSource.startsWith('~/')) {
        return false
    }
    // Scoped npm packages like @tanstack/react-query
    if (importSource.startsWith('@') && !importSource.startsWith('@/')) {
        return true
    }
    // Regular npm packages
    return true
}

// Resolve relative import path to absolute
export function resolveImportPath(importSource: string, currentFilePath: string): string {
    if (!importSource.startsWith('.')) {
        // Handle alias paths
        if (importSource.startsWith('@/')) {
            return importSource.replace('@/', 'src/')
        }
        return importSource
    }

    const currentDir = currentFilePath.split('/').slice(0, -1).join('/')
    const parts = importSource.split('/')
    let resolvedParts = currentDir.split('/').filter(Boolean)

    for (const part of parts) {
        if (part === '..') {
            resolvedParts.pop()
        } else if (part !== '.') {
            resolvedParts.push(part)
        }
    }

    let resolved = resolvedParts.join('/')

    // Add extension if missing
    if (!resolved.includes('.')) {
        resolved += '.tsx' // Default to tsx, could be smarter
    }

    return resolved
}

// Analyze a single file's dependencies
export function analyzeFileDependencies(code: string, filePath: string): DependencyInfo {
    const language = detectLanguage(code)
    const imports = extractImports(code, language)
    const exports = extractExports(code, language)

    return {
        filePath,
        imports,
        exports,
        missingDependencies: [],
        circularDependencies: [],
    }
}

// Build a dependency graph from multiple files
export function buildDependencyGraph(
    files: Map<string, string>
): DependencyGraph {
    const graph: DependencyGraph = {
        files: new Map(),
        npmPackages: new Set(),
        missingFiles: new Set(),
    }

    // First pass: analyze each file
    files.forEach((content, path) => {
        const info = analyzeFileDependencies(content, path)
        graph.files.set(path, info)

        // Track npm packages
        info.imports.forEach(imp => {
            if (isNpmPackage(imp.source)) {
                const pkgName = imp.source.startsWith('@')
                    ? imp.source.split('/').slice(0, 2).join('/')
                    : imp.source.split('/')[0]
                graph.npmPackages.add(pkgName)
            }
        })
    })

    // Second pass: find missing and circular dependencies
    graph.files.forEach((info, filePath) => {
        info.imports.forEach(imp => {
            if (!isNpmPackage(imp.source)) {
                const resolvedPath = resolveImportPath(imp.source, filePath)

                // Check if file exists in graph
                const exists = Array.from(files.keys()).some(f =>
                    f === resolvedPath ||
                    f === resolvedPath.replace(/\.(ts|tsx|js|jsx)$/, '') ||
                    f.startsWith(resolvedPath.replace(/\.(ts|tsx|js|jsx)$/, ''))
                )

                if (!exists) {
                    info.missingDependencies.push(imp.source)
                    graph.missingFiles.add(resolvedPath)
                }
            }
        })
    })

    return graph
}

// Generate report of dependencies
export interface DependencyReport {
    totalFiles: number
    totalImports: number
    totalExports: number
    npmPackages: string[]
    missingDependencies: { file: string; missing: string[] }[]
    suggestions: string[]
}

export function generateDependencyReport(graph: DependencyGraph): DependencyReport {
    const missingDeps: { file: string; missing: string[] }[] = []
    let totalImports = 0
    let totalExports = 0

    graph.files.forEach((info, path) => {
        totalImports += info.imports.length
        totalExports += info.exports.length

        if (info.missingDependencies.length > 0) {
            missingDeps.push({
                file: path,
                missing: info.missingDependencies,
            })
        }
    })

    const suggestions: string[] = []

    if (graph.missingFiles.size > 0) {
        suggestions.push(`Create ${graph.missingFiles.size} missing file(s) to resolve import errors`)
    }

    if (!graph.npmPackages.has('react') && Array.from(graph.files.values()).some(f =>
        f.imports.some(i => i.source.includes('react'))
    )) {
        suggestions.push('Install React: npm install react react-dom')
    }

    return {
        totalFiles: graph.files.size,
        totalImports,
        totalExports,
        npmPackages: Array.from(graph.npmPackages).sort(),
        missingDependencies: missingDeps,
        suggestions,
    }
}
