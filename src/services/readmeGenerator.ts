/**
 * README Generator Service
 * Auto-generates professional README.md files for projects
 */

export interface ProjectInfo {
    name: string
    description?: string
    language: string
    framework?: string
    features: string[]
    dependencies: string[]
    hasTests: boolean
    hasDocker: boolean
    hasCI: boolean
    license?: string
}

/**
 * Analyze project files to extract info
 */
export function analyzeProject(files: Map<string, string>): ProjectInfo {
    const info: ProjectInfo = {
        name: 'Project',
        language: 'javascript',
        features: [],
        dependencies: [],
        hasTests: false,
        hasDocker: false,
        hasCI: false
    }

    // Check package.json
    const pkg = files.get('package.json')
    if (pkg) {
        try {
            const parsed = JSON.parse(pkg)
            info.name = parsed.name || info.name
            info.description = parsed.description
            info.license = parsed.license
            if (parsed.dependencies) {
                info.dependencies = Object.keys(parsed.dependencies)

                // Detect framework
                if (parsed.dependencies.react) info.framework = 'React'
                if (parsed.dependencies.vue) info.framework = 'Vue'
                if (parsed.dependencies.next) info.framework = 'Next.js'
                if (parsed.dependencies.express) info.framework = 'Express'
                if (parsed.dependencies['@tauri-apps/api']) info.framework = 'Tauri'
            }
            if (parsed.devDependencies) {
                if (parsed.devDependencies.jest || parsed.devDependencies.vitest) {
                    info.hasTests = true
                }
                if (parsed.devDependencies.typescript) {
                    info.language = 'typescript'
                }
            }
        } catch { }
    }

    // Check for Docker
    if (files.has('Dockerfile') || files.has('docker-compose.yml')) {
        info.hasDocker = true
    }

    // Check for CI
    if (Array.from(files.keys()).some(f => f.includes('.github/workflows'))) {
        info.hasCI = true
    }

    // Detect features from code
    files.forEach((content, path) => {
        if (path.includes('auth') || content.includes('authentication')) {
            if (!info.features.includes('Authentication')) {
                info.features.push('Authentication')
            }
        }
        if (content.includes('database') || content.includes('prisma') || content.includes('mongoose')) {
            if (!info.features.includes('Database')) {
                info.features.push('Database')
            }
        }
        if (content.includes('api') || content.includes('fetch') || content.includes('axios')) {
            if (!info.features.includes('API Integration')) {
                info.features.push('API Integration')
            }
        }
    })

    return info
}

/**
 * Generate README content
 */
export function generateReadme(info: ProjectInfo, templateStyle: 'minimal' | 'detailed' | 'professional' = 'professional'): string {
    const badges = generateBadges(info)
    const techStack = generateTechStack(info)
    const installation = generateInstallation(info)
    const features = generateFeaturesList(info)

    if (templateStyle === 'minimal') {
        return `# ${info.name}

${info.description || 'A modern application.'}

## Quick Start

\`\`\`bash
npm install
npm run dev
\`\`\`

## License

${info.license || 'MIT'}
`
    }

    return `# ${info.name}

${badges}

${info.description || '> A modern application built with cutting-edge technology.'}

---

## ✨ Features

${features}

---

## 🛠️ Tech Stack

${techStack}

---

## 🚀 Quick Start

${installation}

---

## 📁 Project Structure

\`\`\`
src/
├── components/     # UI components
├── services/       # Business logic
├── stores/         # State management
├── styles/         # CSS & styling
└── utils/          # Helper functions
\`\`\`

---

${info.hasTests ? `## 🧪 Testing

\`\`\`bash
npm test
\`\`\`

---

` : ''}${info.hasDocker ? `## 🐳 Docker

\`\`\`bash
docker-compose up
\`\`\`

---

` : ''}## 📝 License

${info.license ? `This project is licensed under the ${info.license} License.` : 'MIT License'}

---

<p align="center">
  Made with ❤️ by <a href="#">Your Team</a>
</p>
`
}

function generateBadges(info: ProjectInfo): string {
    const badges = []

    if (info.language === 'typescript') {
        badges.push('![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white)')
    } else {
        badges.push('![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)')
    }

    if (info.framework) {
        const frameworkBadges: Record<string, string> = {
            'React': '![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)',
            'Next.js': '![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=next.js&logoColor=white)',
            'Vue': '![Vue](https://img.shields.io/badge/Vue.js-4FC08D?style=flat-square&logo=vue.js&logoColor=white)',
            'Tauri': '![Tauri](https://img.shields.io/badge/Tauri-FFC131?style=flat-square&logo=tauri&logoColor=black)',
            'Express': '![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)',
        }
        if (frameworkBadges[info.framework]) {
            badges.push(frameworkBadges[info.framework])
        }
    }

    if (info.license) {
        badges.push(`![License](https://img.shields.io/badge/License-${info.license}-blue?style=flat-square)`)
    }

    if (info.hasCI) {
        badges.push('![Build](https://img.shields.io/badge/Build-Passing-brightgreen?style=flat-square)')
    }

    return badges.join(' ')
}

function generateTechStack(info: ProjectInfo): string {
    const stack = []

    stack.push(`- **Language:** ${info.language === 'typescript' ? 'TypeScript' : 'JavaScript'}`)

    if (info.framework) {
        stack.push(`- **Framework:** ${info.framework}`)
    }

    if (info.dependencies.length > 0) {
        const keyDeps = info.dependencies.slice(0, 5).join(', ')
        stack.push(`- **Key Dependencies:** ${keyDeps}`)
    }

    return stack.join('\n')
}

function generateInstallation(info: ProjectInfo): string {
    return `### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

\`\`\`bash
# Clone the repository
git clone https://github.com/username/${info.name}.git
cd ${info.name}

# Install dependencies
npm install

# Start development server
npm run dev
\`\`\`

### Build

\`\`\`bash
npm run build
\`\`\`
`
}

function generateFeaturesList(info: ProjectInfo): string {
    const features = [...info.features]

    // Add default features based on framework
    if (info.framework === 'React') features.push('React Components')
    if (info.framework === 'Tauri') features.push('Cross-platform Desktop')
    if (info.hasTests) features.push('Comprehensive Tests')
    if (info.hasDocker) features.push('Docker Support')
    if (info.hasCI) features.push('CI/CD Pipeline')

    if (features.length === 0) {
        features.push('Modern Architecture', 'Best Practices', 'Easy Setup')
    }

    return features.map(f => `- ✅ ${f}`).join('\n')
}

/**
 * Generate CHANGELOG.md content
 */
export function generateChangelog(version: string, changes: string[]): string {
    const date = new Date().toISOString().split('T')[0]

    return `# Changelog

All notable changes to this project will be documented in this file.

## [${version}] - ${date}

### Added

${changes.map(c => `- ${c}`).join('\n')}

### Changed

- Updated dependencies

### Fixed

- Various bug fixes
`
}

/**
 * Generate CONTRIBUTING.md
 */
export function generateContributing(projectName: string): string {
    return `# Contributing to ${projectName}

Thank you for considering contributing! 🎉

## How to Contribute

1. Fork the repository
2. Create a feature branch: \`git checkout -b feature/amazing-feature\`
3. Make your changes
4. Run tests: \`npm test\`
5. Commit your changes: \`git commit -m 'Add amazing feature'\`
6. Push to the branch: \`git push origin feature/amazing-feature\`
7. Open a Pull Request

## Code Style

- Use TypeScript where possible
- Follow existing code patterns
- Add tests for new features
- Update documentation as needed

## Questions?

Open an issue or reach out to the maintainers.
`
}
