/**
 * ZIP Import/Export Service
 * Handles project import from ZIP files and export to ZIP
 */

import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import { detectLanguage } from './codeAnalysis'

export interface ProjectFile {
    path: string
    content: string
    language: string
}

export interface ImportResult {
    success: boolean
    files: ProjectFile[]
    errors: string[]
    projectName: string
}

export interface ExportOptions {
    projectName: string
    includeNodeModules?: boolean
    includeGit?: boolean
}

// File extensions to process as text
const TEXT_EXTENSIONS = new Set([
    'ts', 'tsx', 'js', 'jsx', 'json', 'html', 'css', 'scss', 'sass', 'less',
    'md', 'txt', 'yaml', 'yml', 'toml', 'xml', 'svg', 'env', 'gitignore',
    'py', 'rs', 'go', 'java', 'kt', 'swift', 'c', 'cpp', 'h', 'hpp',
    'rb', 'php', 'sh', 'bash', 'zsh', 'fish', 'ps1', 'bat', 'cmd',
    'sql', 'graphql', 'prisma', 'vue', 'svelte', 'astro',
    'dockerfile', 'makefile', 'cmake', 'gradle', 'editorconfig',
    'eslintrc', 'prettierrc', 'babelrc', 'nvmrc', 'npmrc',
])

// Directories to skip during import
const SKIP_DIRECTORIES = new Set([
    'node_modules',
    '.git',
    '.next',
    '.nuxt',
    'dist',
    'build',
    'out',
    '.cache',
    '.turbo',
    'coverage',
    '__pycache__',
    '.venv',
    'venv',
    'target', // Rust
    'vendor', // Go
])

// Get file extension from path
function getExtension(path: string): string {
    const parts = path.split('.')
    if (parts.length < 2) return ''
    return parts[parts.length - 1].toLowerCase()
}

// Check if file should be included
function shouldIncludeFile(path: string): boolean {
    const ext = getExtension(path)
    const fileName = path.split('/').pop() || ''

    // Skip hidden files except some config files
    if (fileName.startsWith('.') && !TEXT_EXTENSIONS.has(fileName.slice(1))) {
        return false
    }

    // Check if in skip directories
    const pathParts = path.split('/')
    for (const part of pathParts) {
        if (SKIP_DIRECTORIES.has(part)) {
            return false
        }
    }

    // Check extension
    return TEXT_EXTENSIONS.has(ext) ||
        fileName === 'Dockerfile' ||
        fileName === 'Makefile' ||
        fileName.startsWith('.') // Config files like .env, .gitignore
}

// Import a ZIP file
export async function importZip(file: File): Promise<ImportResult> {
    const result: ImportResult = {
        success: false,
        files: [],
        errors: [],
        projectName: file.name.replace(/\.zip$/i, ''),
    }

    try {
        const zip = await JSZip.loadAsync(file)
        const filePromises: Promise<void>[] = []

        // Find the root directory (if ZIP has a single root folder)
        const entries = Object.keys(zip.files)
        let rootPrefix = ''

        if (entries.length > 0) {
            const firstEntry = entries[0]
            const firstSlash = firstEntry.indexOf('/')
            if (firstSlash > 0) {
                const possibleRoot = firstEntry.substring(0, firstSlash + 1)
                const allInRoot = entries.every(e => e.startsWith(possibleRoot) || e === possibleRoot.slice(0, -1))
                if (allInRoot) {
                    rootPrefix = possibleRoot
                    result.projectName = possibleRoot.slice(0, -1)
                }
            }
        }

        zip.forEach((relativePath, zipEntry) => {
            // Skip directories
            if (zipEntry.dir) return

            // Remove root prefix if exists
            let cleanPath = relativePath
            if (rootPrefix && relativePath.startsWith(rootPrefix)) {
                cleanPath = relativePath.substring(rootPrefix.length)
            }

            // Check if should include
            if (!shouldIncludeFile(cleanPath)) return

            const promise = zipEntry.async('text')
                .then(content => {
                    const language = detectLanguage(content)
                    result.files.push({
                        path: cleanPath,
                        content,
                        language,
                    })
                })
                .catch(err => {
                    result.errors.push(`Failed to read ${cleanPath}: ${err.message}`)
                })

            filePromises.push(promise)
        })

        await Promise.all(filePromises)
        result.success = result.files.length > 0

        // Sort files by path
        result.files.sort((a, b) => a.path.localeCompare(b.path))

    } catch (error) {
        result.errors.push(`Failed to read ZIP file: ${(error as Error).message}`)
    }

    return result
}

// Export files to ZIP
export async function exportZip(
    files: Map<string, string>,
    options: ExportOptions
): Promise<boolean> {
    try {
        const zip = new JSZip()
        const folderName = options.projectName || 'project'
        const folder = zip.folder(folderName)

        if (!folder) {
            throw new Error('Failed to create ZIP folder')
        }

        // Add all files
        files.forEach((content, path) => {
            folder.file(path, content)
        })

        // Generate and download
        const blob = await zip.generateAsync({
            type: 'blob',
            compression: 'DEFLATE',
            compressionOptions: { level: 6 }
        })

        saveAs(blob, `${folderName}.zip`)
        return true

    } catch (error) {
        console.error('Failed to export ZIP:', error)
        return false
    }
}

// Read a single file from upload
export async function readUploadedFile(file: File): Promise<ProjectFile | null> {
    try {
        const content = await file.text()
        const language = detectLanguage(content)

        return {
            path: file.name,
            content,
            language,
        }
    } catch (error) {
        console.error('Failed to read file:', error)
        return null
    }
}

// Generate package.json for a new project
export function generatePackageJson(projectName: string, stack: string[]): string {
    const deps: Record<string, string> = {}
    const devDeps: Record<string, string> = {}

    // Add dependencies based on stack
    if (stack.includes('react')) {
        deps['react'] = '^18.2.0'
        deps['react-dom'] = '^18.2.0'
        devDeps['@types/react'] = '^18.2.0'
        devDeps['@types/react-dom'] = '^18.2.0'
    }

    if (stack.includes('typescript')) {
        devDeps['typescript'] = '^5.0.0'
    }

    if (stack.includes('tailwind')) {
        devDeps['tailwindcss'] = '^3.4.0'
        devDeps['autoprefixer'] = '^10.0.0'
        devDeps['postcss'] = '^8.0.0'
    }

    if (stack.includes('vite')) {
        devDeps['vite'] = '^5.0.0'
        devDeps['@vitejs/plugin-react'] = '^4.0.0'
    }

    const pkg = {
        name: projectName.toLowerCase().replace(/\s+/g, '-'),
        version: '1.0.0',
        private: true,
        type: 'module',
        scripts: {
            dev: 'vite',
            build: 'tsc && vite build',
            preview: 'vite preview',
        },
        dependencies: deps,
        devDependencies: devDeps,
    }

    return JSON.stringify(pkg, null, 2)
}
