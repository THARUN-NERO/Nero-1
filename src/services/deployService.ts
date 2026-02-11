/**
 * Deploy Service
 * One-click deployment to popular platforms
 */

export type DeployPlatform = 'vercel' | 'netlify' | 'cloudflare' | 'railway' | 'render'

export interface DeployConfig {
    platform: DeployPlatform
    projectName: string
    framework: string
    buildCommand?: string
    outputDir?: string
    envVars?: Record<string, string>
}

export interface DeployResult {
    success: boolean
    url?: string
    message: string
    logs?: string[]
}

/**
 * Get deployment instructions for a platform
 */
export function getDeployInstructions(platform: DeployPlatform): string {
    const instructions: Record<DeployPlatform, string> = {
        vercel: `## Deploy to Vercel

### Option 1: Vercel CLI
\`\`\`bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
\`\`\`

### Option 2: Git Integration
1. Push to GitHub/GitLab
2. Import at [vercel.com/new](https://vercel.com/new)
3. Select your repo
4. Click Deploy

### Environment Variables
Set in Vercel Dashboard → Settings → Environment Variables
`,

        netlify: `## Deploy to Netlify

### Option 1: Netlify CLI
\`\`\`bash
# Install Netlify CLI
npm i -g netlify-cli

# Deploy
netlify deploy --prod
\`\`\`

### Option 2: Drag & Drop
1. Run \`npm run build\`
2. Go to [app.netlify.com/drop](https://app.netlify.com/drop)
3. Drag your \`dist\` folder

### Option 3: Git Integration
1. Push to GitHub
2. Import at netlify.com
`,

        cloudflare: `## Deploy to Cloudflare Pages

### Option 1: Wrangler CLI
\`\`\`bash
# Install Wrangler
npm i -g wrangler

# Login
wrangler login

# Deploy
npx wrangler pages deploy dist
\`\`\`

### Option 2: Git Integration
1. Go to [dash.cloudflare.com](https://dash.cloudflare.com)
2. Pages → Create Project
3. Connect Git repo
`,

        railway: `## Deploy to Railway

### Option 1: Railway CLI
\`\`\`bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Deploy
railway up
\`\`\`

### Option 2: Dashboard
1. Go to [railway.app](https://railway.app)
2. New Project → Deploy from GitHub
3. Select your repo
`,

        render: `## Deploy to Render

1. Go to [render.com](https://render.com)
2. New → Static Site (for frontend) or Web Service (for backend)
3. Connect your GitHub repo
4. Configure:
   - Build Command: \`npm run build\`
   - Publish Directory: \`dist\`
5. Create Service
`
    }

    return instructions[platform]
}

/**
 * Generate platform-specific config files
 */
export function generateDeployConfig(config: DeployConfig): Map<string, string> {
    const files = new Map<string, string>()

    switch (config.platform) {
        case 'vercel':
            files.set('vercel.json', JSON.stringify({
                framework: config.framework === 'nextjs' ? 'nextjs' : null,
                buildCommand: config.buildCommand || 'npm run build',
                outputDirectory: config.outputDir || 'dist',
                rewrites: [{ source: '/(.*)', destination: '/index.html' }]
            }, null, 2))
            break

        case 'netlify':
            files.set('netlify.toml', `[build]
  command = "${config.buildCommand || 'npm run build'}"
  publish = "${config.outputDir || 'dist'}"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
`)
            break

        case 'cloudflare':
            files.set('wrangler.toml', `name = "${config.projectName}"
compatibility_date = "${new Date().toISOString().split('T')[0]}"

[site]
bucket = "./${config.outputDir || 'dist'}"
`)
            break

        case 'railway':
            files.set('railway.json', JSON.stringify({
                schema: 'https://railway.app/railway.schema.json',
                build: { builder: 'NIXPACKS' },
                deploy: {
                    startCommand: config.framework === 'nextjs' ? 'npm start' : 'npx serve dist'
                }
            }, null, 2))
            break

        case 'render':
            files.set('render.yaml', `services:
  - type: web
    name: ${config.projectName}
    env: static
    buildCommand: ${config.buildCommand || 'npm run build'}
    staticPublishPath: ${config.outputDir || './dist'}
    routes:
      - type: rewrite
        source: /*
        destination: /index.html
`)
            break
    }

    return files
}

/**
 * Generate CI/CD workflow for GitHub Actions
 */
export function generateGitHubWorkflow(config: DeployConfig): string {
    const platformSecrets: Record<DeployPlatform, string> = {
        vercel: 'VERCEL_TOKEN',
        netlify: 'NETLIFY_AUTH_TOKEN',
        cloudflare: 'CLOUDFLARE_API_TOKEN',
        railway: 'RAILWAY_TOKEN',
        render: 'RENDER_API_KEY'
    }

    return `name: Deploy to ${config.platform}

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: ${config.buildCommand || 'npm run build'}
        env:
          NODE_ENV: production

      - name: Deploy to ${config.platform}
        if: github.ref == 'refs/heads/main'
        run: |
          ${getDeployCommand(config.platform)}
        env:
          ${platformSecrets[config.platform]}: \${{ secrets.${platformSecrets[config.platform]} }}
`
}

function getDeployCommand(platform: DeployPlatform): string {
    switch (platform) {
        case 'vercel':
            return 'npx vercel --prod --token=$VERCEL_TOKEN'
        case 'netlify':
            return 'npx netlify deploy --prod --auth=$NETLIFY_AUTH_TOKEN'
        case 'cloudflare':
            return 'npx wrangler pages deploy dist --project-name=$PROJECT_NAME'
        case 'railway':
            return 'npx @railway/cli up'
        case 'render':
            return 'curl -X POST $RENDER_DEPLOY_HOOK_URL'
    }
}

/**
 * Get recommended platform based on project
 */
export function getRecommendedPlatform(framework: string): DeployPlatform {
    const recommendations: Record<string, DeployPlatform> = {
        'nextjs': 'vercel',
        'react': 'vercel',
        'vue': 'netlify',
        'svelte': 'netlify',
        'express': 'railway',
        'fastapi': 'railway',
        'flask': 'render',
        'static': 'cloudflare'
    }

    return recommendations[framework.toLowerCase()] || 'vercel'
}

/**
 * Platform info for UI
 */
export const PLATFORM_INFO: Record<DeployPlatform, { name: string; icon: string; description: string; url: string }> = {
    vercel: {
        name: 'Vercel',
        icon: '▲',
        description: 'Best for Next.js and React',
        url: 'https://vercel.com'
    },
    netlify: {
        name: 'Netlify',
        icon: '◆',
        description: 'Great for static sites and JAMstack',
        url: 'https://netlify.com'
    },
    cloudflare: {
        name: 'Cloudflare Pages',
        icon: '☁',
        description: 'Fast global CDN, generous free tier',
        url: 'https://pages.cloudflare.com'
    },
    railway: {
        name: 'Railway',
        icon: '🚂',
        description: 'Best for backends and databases',
        url: 'https://railway.app'
    },
    render: {
        name: 'Render',
        icon: '⬢',
        description: 'Full-stack cloud platform',
        url: 'https://render.com'
    }
}
