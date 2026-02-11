/**
 * Refactoring Service
 * Multi-file refactoring operations
 * Helps connect and organize pasted code across files
 */

import { findSymbol, findReferences, findDependents } from './codebaseIndexer'

export interface RefactorResult {
    success: boolean
    changes: FileChange[]
    message: string
}

export interface FileChange {
    file: string
    oldContent: string
    newContent: string
    description: string
}

export interface RenameOptions {
    oldName: string
    newName: string
    includeImports: boolean
    includeReferences: boolean
}

/**
 * Rename a symbol across all files
 */
export function renameSymbol(
    files: Map<string, string>,
    options: RenameOptions
): RefactorResult {
    const changes: FileChange[] = []
    const { oldName, newName, includeImports, includeReferences } = options

    // Find all occurrences
    const symbols = findSymbol(oldName)
    if (symbols.length === 0) {
        return {
            success: false,
            changes: [],
            message: `Symbol "${oldName}" not found in codebase`
        }
    }

    // Get files that reference this symbol
    const referenceFiles = includeReferences ? findReferences(oldName) : []
    const dependentFiles = includeImports ? findDependents(symbols[0].file) : []

    // Build set of files to modify
    const filesToModify = new Set<string>()

    // Add definition file
    symbols.forEach(s => filesToModify.add(s.file))

    // Add reference files
    referenceFiles.forEach(r => filesToModify.add(r.file))
    dependentFiles.forEach(f => filesToModify.add(f))

    // Apply changes to each file
    filesToModify.forEach(filePath => {
        const content = files.get(filePath)
        if (!content) return

        // Replace all occurrences (word boundary aware)
        const regex = new RegExp(`\\b${escapeRegex(oldName)}\\b`, 'g')
        const newContent = content.replace(regex, newName)

        if (newContent !== content) {
            changes.push({
                file: filePath,
                oldContent: content,
                newContent,
                description: `Renamed "${oldName}" to "${newName}"`
            })
        }
    })

    return {
        success: true,
        changes,
        message: `Renamed "${oldName}" to "${newName}" in ${changes.length} files`
    }
}

/**
 * Extract selected code to a new file
 */
export function extractToFile(
    sourceFile: string,
    sourceContent: string,
    selectedCode: string,
    targetPath: string,
    exportName: string
): RefactorResult {
    const changes: FileChange[] = []

    // Create new file with the extracted code
    const newFileContent = `/**
 * Extracted from ${sourceFile}
 */

export ${selectedCode}`

    changes.push({
        file: targetPath,
        oldContent: '',
        newContent: newFileContent,
        description: `Created new file with extracted code`
    })

    // Update source file - add import and replace code
    const relativePath = getRelativeImportPath(sourceFile, targetPath)
    const importStatement = `import { ${exportName} } from '${relativePath}'`

    // Add import at top (after existing imports)
    let updatedSource = sourceContent
    const importInsertPos = findImportInsertPosition(sourceContent)
    updatedSource =
        updatedSource.slice(0, importInsertPos) +
        importStatement + '\n' +
        updatedSource.slice(importInsertPos)

    // Replace the extracted code with a reference
    updatedSource = updatedSource.replace(selectedCode, exportName)

    changes.push({
        file: sourceFile,
        oldContent: sourceContent,
        newContent: updatedSource,
        description: `Extracted code to ${targetPath}`
    })

    return {
        success: true,
        changes,
        message: `Extracted to ${targetPath}`
    }
}

/**
 * Move a file and update all imports
 */
export function moveFile(
    files: Map<string, string>,
    oldPath: string,
    newPath: string
): RefactorResult {
    const changes: FileChange[] = []
    const content = files.get(oldPath)

    if (!content) {
        return {
            success: false,
            changes: [],
            message: `File "${oldPath}" not found`
        }
    }

    // Find all files that import this file
    const dependents = findDependents(oldPath)

    // Update imports in dependent files
    dependents.forEach(depPath => {
        const depContent = files.get(depPath)
        if (!depContent) return

        const oldImportPath = getRelativeImportPath(depPath, oldPath)
        const newImportPath = getRelativeImportPath(depPath, newPath)

        const updatedContent = depContent.replace(
            new RegExp(`from ['"]${escapeRegex(oldImportPath)}['"]`, 'g'),
            `from '${newImportPath}'`
        )

        if (updatedContent !== depContent) {
            changes.push({
                file: depPath,
                oldContent: depContent,
                newContent: updatedContent,
                description: `Updated import path for moved file`
            })
        }
    })

    // "Move" the file (delete old, create new)
    changes.push({
        file: oldPath,
        oldContent: content,
        newContent: '', // Empty = delete
        description: `Deleted original file`
    })

    changes.push({
        file: newPath,
        oldContent: '',
        newContent: content,
        description: `Created file at new location`
    })

    return {
        success: true,
        changes,
        message: `Moved ${oldPath} to ${newPath}, updated ${dependents.length} imports`
    }
}

/**
 * Add missing imports for undefined symbols
 */
export function addMissingImports(
    filePath: string,
    content: string,
    undefinedSymbols: string[]
): RefactorResult {
    const changes: FileChange[] = []
    const importsToAdd: string[] = []

    undefinedSymbols.forEach(symbol => {
        const found = findSymbol(symbol)
        if (found.length > 0) {
            const source = found[0].file
            if (source !== filePath) {
                const importPath = getRelativeImportPath(filePath, source)
                importsToAdd.push(`import { ${symbol} } from '${importPath}'`)
            }
        }
    })

    if (importsToAdd.length === 0) {
        return {
            success: true,
            changes: [],
            message: 'No imports to add'
        }
    }

    // Insert imports at the top
    const insertPos = findImportInsertPosition(content)
    const newContent =
        content.slice(0, insertPos) +
        importsToAdd.join('\n') + '\n' +
        content.slice(insertPos)

    changes.push({
        file: filePath,
        oldContent: content,
        newContent,
        description: `Added ${importsToAdd.length} missing imports`
    })

    return {
        success: true,
        changes,
        message: `Added ${importsToAdd.length} imports`
    }
}

/**
 * Organize imports (sort and group)
 */
export function organizeImports(filePath: string, content: string): RefactorResult {
    const lines = content.split('\n')
    const imports: string[] = []
    const otherLines: string[] = []

    // Separate imports from other code
    lines.forEach((line) => {
        if (line.trim().startsWith('import ')) {
            imports.push(line)
        } else if (imports.length > 0 && line.trim() === '') {
            // Skip empty lines after imports
        } else {
            otherLines.push(line)
        }
    })

    if (imports.length === 0) {
        return { success: true, changes: [], message: 'No imports to organize' }
    }

    // Sort imports: external first, then internal
    const externalImports = imports.filter(i => !i.includes('./') && !i.includes('../'))
    const internalImports = imports.filter(i => i.includes('./') || i.includes('../'))

    externalImports.sort()
    internalImports.sort()

    const organizedImports = [...externalImports, '', ...internalImports]
    const newContent = [...organizedImports, '', ...otherLines.filter(l => l.trim() !== '' || otherLines.indexOf(l) > 0)].join('\n')

    return {
        success: true,
        changes: [{
            file: filePath,
            oldContent: content,
            newContent,
            description: 'Organized imports'
        }],
        message: `Organized ${imports.length} imports`
    }
}

// Helper functions

function escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function getRelativeImportPath(from: string, to: string): string {
    const fromParts = from.replace(/\\/g, '/').split('/').slice(0, -1)
    const toParts = to.replace(/\\/g, '/').split('/')

    let i = 0
    while (i < fromParts.length && i < toParts.length && fromParts[i] === toParts[i]) {
        i++
    }

    const ups = fromParts.length - i
    const remaining = toParts.slice(i)

    let path = ups === 0 ? './' : '../'.repeat(ups)
    path += remaining.join('/')

    return path.replace(/\.(ts|tsx|js|jsx)$/, '')
}

function findImportInsertPosition(content: string): number {
    const lines = content.split('\n')
    let lastImportEnd = 0

    for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim().startsWith('import ')) {
            lastImportEnd = content.indexOf('\n', lastImportEnd + lines[i].length + 1)
        } else if (lastImportEnd > 0 && lines[i].trim() !== '') {
            break
        }
    }

    return lastImportEnd > 0 ? lastImportEnd + 1 : 0
}
