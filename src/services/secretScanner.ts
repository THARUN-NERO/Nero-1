/**
 * Secret Scanner Service
 * Detects API keys, tokens, passwords, and other secrets in pasted code
 * Critical security feature for market-ready product
 */

export interface SecretMatch {
    type: SecretType
    value: string
    maskedValue: string
    line: number
    column: number
    severity: 'critical' | 'high' | 'medium' | 'low'
    description: string
    suggestion: string
}

export type SecretType =
    | 'aws_access_key'
    | 'aws_secret_key'
    | 'github_token'
    | 'github_oauth'
    | 'openai_key'
    | 'google_api_key'
    | 'stripe_key'
    | 'firebase_key'
    | 'jwt_token'
    | 'private_key'
    | 'password'
    | 'bearer_token'
    | 'database_url'
    | 'generic_api_key'
    | 'ssh_key'

interface SecretPattern {
    type: SecretType
    patterns: RegExp[]
    severity: 'critical' | 'high' | 'medium' | 'low'
    description: string
    envVar: string
}

// Comprehensive secret detection patterns
const SECRET_PATTERNS: SecretPattern[] = [
    {
        type: 'aws_access_key',
        patterns: [/AKIA[0-9A-Z]{16}/g],
        severity: 'critical',
        description: 'AWS Access Key ID',
        envVar: 'AWS_ACCESS_KEY_ID'
    },
    {
        type: 'aws_secret_key',
        patterns: [/(?<![A-Za-z0-9/+=])[A-Za-z0-9/+=]{40}(?![A-Za-z0-9/+=])/g],
        severity: 'critical',
        description: 'Possible AWS Secret Access Key',
        envVar: 'AWS_SECRET_ACCESS_KEY'
    },
    {
        type: 'github_token',
        patterns: [/ghp_[a-zA-Z0-9]{36}/g, /gho_[a-zA-Z0-9]{36}/g, /ghu_[a-zA-Z0-9]{36}/g],
        severity: 'critical',
        description: 'GitHub Personal Access Token',
        envVar: 'GITHUB_TOKEN'
    },
    {
        type: 'github_oauth',
        patterns: [/ghr_[a-zA-Z0-9]{36}/g],
        severity: 'critical',
        description: 'GitHub OAuth Token',
        envVar: 'GITHUB_OAUTH_TOKEN'
    },
    {
        type: 'openai_key',
        patterns: [/sk-[a-zA-Z0-9]{32,}/g],
        severity: 'critical',
        description: 'OpenAI API Key',
        envVar: 'OPENAI_API_KEY'
    },
    {
        type: 'google_api_key',
        patterns: [/AIza[0-9A-Za-z_-]{35}/g],
        severity: 'high',
        description: 'Google API Key',
        envVar: 'GOOGLE_API_KEY'
    },
    {
        type: 'stripe_key',
        patterns: [/sk_live_[0-9a-zA-Z]{24,}/g, /sk_test_[0-9a-zA-Z]{24,}/g],
        severity: 'critical',
        description: 'Stripe Secret Key',
        envVar: 'STRIPE_SECRET_KEY'
    },
    {
        type: 'firebase_key',
        patterns: [/firebase[a-zA-Z]*['":\s]+[a-zA-Z0-9_-]{20,}/gi],
        severity: 'high',
        description: 'Firebase Configuration Key',
        envVar: 'FIREBASE_API_KEY'
    },
    {
        type: 'jwt_token',
        patterns: [/eyJ[a-zA-Z0-9_-]*\.eyJ[a-zA-Z0-9_-]*\.[a-zA-Z0-9_-]*/g],
        severity: 'high',
        description: 'JWT Token',
        envVar: 'JWT_SECRET'
    },
    {
        type: 'private_key',
        patterns: [/-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g],
        severity: 'critical',
        description: 'Private Key',
        envVar: 'PRIVATE_KEY'
    },
    {
        type: 'ssh_key',
        patterns: [/-----BEGIN OPENSSH PRIVATE KEY-----/g],
        severity: 'critical',
        description: 'SSH Private Key',
        envVar: 'SSH_PRIVATE_KEY'
    },
    {
        type: 'bearer_token',
        patterns: [/bearer\s+[a-zA-Z0-9_-]{20,}/gi],
        severity: 'high',
        description: 'Bearer Token',
        envVar: 'AUTH_TOKEN'
    },
    {
        type: 'database_url',
        patterns: [
            /(?:mongodb|postgres|mysql|redis):\/\/[^:\s]+:[^@\s]+@[^\s]+/gi,
            /DATABASE_URL\s*=\s*['"][^'"]+['"]/gi
        ],
        severity: 'critical',
        description: 'Database Connection String',
        envVar: 'DATABASE_URL'
    },
    {
        type: 'password',
        patterns: [
            /password\s*[=:]\s*['"][^'"]{8,}['"]/gi,
            /pwd\s*[=:]\s*['"][^'"]{8,}['"]/gi,
            /secret\s*[=:]\s*['"][^'"]{8,}['"]/gi
        ],
        severity: 'high',
        description: 'Hardcoded Password',
        envVar: 'APP_PASSWORD'
    },
    {
        type: 'generic_api_key',
        patterns: [
            /api[_-]?key\s*[=:]\s*['"][a-zA-Z0-9_-]{16,}['"]/gi,
            /apikey\s*[=:]\s*['"][a-zA-Z0-9_-]{16,}['"]/gi
        ],
        severity: 'medium',
        description: 'Generic API Key',
        envVar: 'API_KEY'
    }
]

// Mask secret value for display
function maskSecret(value: string): string {
    if (value.length <= 8) return '****'
    const show = Math.min(4, Math.floor(value.length / 4))
    return value.slice(0, show) + '****' + value.slice(-show)
}

// Get line and column for a match
function getPosition(code: string, index: number): { line: number; column: number } {
    const lines = code.slice(0, index).split('\n')
    return {
        line: lines.length,
        column: lines[lines.length - 1].length + 1
    }
}

/**
 * Scan code for secrets and sensitive data
 */
export function scanForSecrets(code: string): SecretMatch[] {
    const matches: SecretMatch[] = []
    const seenValues = new Set<string>()

    for (const pattern of SECRET_PATTERNS) {
        for (const regex of pattern.patterns) {
            // Reset regex state
            regex.lastIndex = 0
            let match

            while ((match = regex.exec(code)) !== null) {
                const value = match[0]

                // Skip duplicates
                if (seenValues.has(value)) continue
                seenValues.add(value)

                const position = getPosition(code, match.index)

                matches.push({
                    type: pattern.type,
                    value,
                    maskedValue: maskSecret(value),
                    line: position.line,
                    column: position.column,
                    severity: pattern.severity,
                    description: pattern.description,
                    suggestion: `Move to environment variable: ${pattern.envVar}`
                })
            }
        }
    }

    // Sort by severity
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 }
    matches.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity])

    return matches
}

/**
 * Check if code contains any secrets
 */
export function hasSecrets(code: string): boolean {
    return scanForSecrets(code).length > 0
}

/**
 * Get count of secrets by severity
 */
export function getSecretSummary(matches: SecretMatch[]): Record<string, number> {
    return matches.reduce((acc, match) => {
        acc[match.severity] = (acc[match.severity] || 0) + 1
        return acc
    }, {} as Record<string, number>)
}

/**
 * Generate .env template from detected secrets
 */
export function generateEnvTemplate(matches: SecretMatch[]): string {
    const envVars = new Map<string, string>()

    for (const match of matches) {
        const pattern = SECRET_PATTERNS.find(p => p.type === match.type)
        if (pattern && !envVars.has(pattern.envVar)) {
            envVars.set(pattern.envVar, `# ${pattern.description}\n${pattern.envVar}=your_${pattern.type}_here`)
        }
    }

    if (envVars.size === 0) return ''

    return `# Environment Variables
# Generated by Nero - Replace with your actual values
# NEVER commit this file to version control!

${Array.from(envVars.values()).join('\n\n')}
`
}

/**
 * Sanitize code by replacing secrets with env var references
 */
export function sanitizeCode(code: string, matches: SecretMatch[]): string {
    let sanitized = code

    // Sort by value length descending to replace longer matches first
    const sortedMatches = [...matches].sort((a, b) => b.value.length - a.value.length)

    for (const match of sortedMatches) {
        const pattern = SECRET_PATTERNS.find(p => p.type === match.type)
        if (pattern) {
            const replacement = `process.env.${pattern.envVar}`
            sanitized = sanitized.replace(match.value, replacement)
        }
    }

    return sanitized
}

/**
 * Generate .gitignore entries for sensitive files
 */
export function generateGitignoreEntries(): string {
    return `# Environment and secrets
.env
.env.local
.env.*.local
*.pem
*.key
*.p12
*.pfx

# IDE and editor secrets
.idea/
.vscode/settings.json

# OS files
.DS_Store
Thumbs.db
`
}
