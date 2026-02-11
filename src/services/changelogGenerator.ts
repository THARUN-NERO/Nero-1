/**
 * Changelog Generator Service
 * Generates CHANGELOG.md from file changes and commit messages
 */

export interface ChangeEntry {
    type: 'added' | 'changed' | 'fixed' | 'removed' | 'security' | 'deprecated'
    description: string
    file?: string
}

export interface VersionEntry {
    version: string
    date: string
    changes: ChangeEntry[]
}

/**
 * Generate CHANGELOG.md content
 */
export function generateChangelog(
    versions: VersionEntry[],
    projectName: string = 'Project'
): string {
    let content = `# Changelog

All notable changes to ${projectName} will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

`

    versions.forEach(version => {
        content += `## [${version.version}] - ${version.date}\n\n`

        // Group changes by type
        const grouped: Record<string, ChangeEntry[]> = {
            added: [],
            changed: [],
            fixed: [],
            removed: [],
            security: [],
            deprecated: []
        }

        version.changes.forEach(change => {
            grouped[change.type].push(change)
        })

        // Add each section
        Object.entries(grouped).forEach(([type, changes]) => {
            if (changes.length > 0) {
                content += `### ${capitalize(type)}\n\n`
                changes.forEach(change => {
                    content += `- ${change.description}`
                    if (change.file) {
                        content += ` (\`${change.file}\`)`
                    }
                    content += '\n'
                })
                content += '\n'
            }
        })
    })

    return content
}

/**
 * Detect change type from file diff or commit message
 */
export function detectChangeType(message: string): ChangeEntry['type'] {
    const lower = message.toLowerCase()

    if (lower.includes('add') || lower.includes('new') || lower.includes('create')) {
        return 'added'
    }
    if (lower.includes('fix') || lower.includes('bug') || lower.includes('patch')) {
        return 'fixed'
    }
    if (lower.includes('remove') || lower.includes('delete')) {
        return 'removed'
    }
    if (lower.includes('security') || lower.includes('vuln')) {
        return 'security'
    }
    if (lower.includes('deprecate')) {
        return 'deprecated'
    }

    return 'changed'
}

/**
 * Generate version from changes (semantic versioning suggestion)
 */
export function suggestVersion(
    currentVersion: string,
    changes: ChangeEntry[]
): string {
    const [major, minor, patch] = currentVersion.split('.').map(Number)

    // Breaking changes = major
    const hasBreaking = changes.some(c =>
        c.description.toLowerCase().includes('breaking') ||
        c.description.toLowerCase().includes('removed')
    )
    if (hasBreaking) {
        return `${major + 1}.0.0`
    }

    // New features = minor
    const hasFeatures = changes.some(c => c.type === 'added')
    if (hasFeatures) {
        return `${major}.${minor + 1}.0`
    }

    // Fixes only = patch
    return `${major}.${minor}.${patch + 1}`
}

/**
 * Create changelog entry from file changes
 */
export function createEntryFromFileChange(
    filePath: string,
    changeType: 'create' | 'modify' | 'delete'
): ChangeEntry {
    const fileName = filePath.split('/').pop() || filePath

    switch (changeType) {
        case 'create':
            return {
                type: 'added',
                description: `Added ${fileName}`,
                file: filePath
            }
        case 'delete':
            return {
                type: 'removed',
                description: `Removed ${fileName}`,
                file: filePath
            }
        default:
            return {
                type: 'changed',
                description: `Updated ${fileName}`,
                file: filePath
            }
    }
}

/**
 * Get today's date in YYYY-MM-DD format
 */
export function getTodayDate(): string {
    return new Date().toISOString().split('T')[0]
}

function capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1)
}
