/**
 * OAuth Service
 * Handles GitHub and Google OAuth authentication
 */

// OAuth configuration - these would be environment variables in production
const OAUTH_CONFIG = {
    github: {
        clientId: import.meta.env.VITE_GITHUB_CLIENT_ID || '',
        authUrl: 'https://github.com/login/oauth/authorize',
        tokenUrl: 'https://github.com/login/oauth/access_token',
        userUrl: 'https://api.github.com/user',
        scope: 'read:user user:email',
    },
    google: {
        clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
        authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenUrl: 'https://oauth2.googleapis.com/token',
        userUrl: 'https://www.googleapis.com/oauth2/v2/userinfo',
        scope: 'openid email profile',
    },
}

export interface OAuthUser {
    id: string
    email: string
    name: string
    avatar?: string
    provider: 'github' | 'google'
}

// Generate random state for CSRF protection
function generateState(): string {
    const array = new Uint8Array(32)
    crypto.getRandomValues(array)
    return Array.from(array, b => b.toString(16).padStart(2, '0')).join('')
}

// Store state in sessionStorage for verification
function storeState(state: string, provider: string): void {
    sessionStorage.setItem('oauth_state', state)
    sessionStorage.setItem('oauth_provider', provider)
}

// Verify state matches
function verifyState(state: string): boolean {
    const storedState = sessionStorage.getItem('oauth_state')
    return storedState === state
}

// Initiate GitHub OAuth flow
export function initiateGitHubOAuth(): void {
    const config = OAUTH_CONFIG.github
    if (!config.clientId) {
        console.error('GitHub OAuth: Client ID not configured')
        alert('GitHub OAuth is not configured. Please set VITE_GITHUB_CLIENT_ID in .env')
        return
    }

    const state = generateState()
    storeState(state, 'github')

    const redirectUri = `${window.location.origin}/auth/callback`
    const params = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: redirectUri,
        scope: config.scope,
        state,
    })

    window.location.href = `${config.authUrl}?${params.toString()}`
}

// Initiate Google OAuth flow
export function initiateGoogleOAuth(): void {
    const config = OAUTH_CONFIG.google
    if (!config.clientId) {
        console.error('Google OAuth: Client ID not configured')
        alert('Google OAuth is not configured. Please set VITE_GOOGLE_CLIENT_ID in .env')
        return
    }

    const state = generateState()
    storeState(state, 'google')

    const redirectUri = `${window.location.origin}/auth/callback`
    const params = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: redirectUri,
        scope: config.scope,
        state,
        response_type: 'code',
        access_type: 'offline',
        prompt: 'consent',
    })

    window.location.href = `${config.authUrl}?${params.toString()}`
}

// Handle OAuth callback
export async function handleOAuthCallback(
    code: string,
    state: string
): Promise<OAuthUser | null> {
    if (!verifyState(state)) {
        console.error('OAuth: State mismatch - possible CSRF attack')
        return null
    }

    const provider = sessionStorage.getItem('oauth_provider') as 'github' | 'google' | null
    if (!provider) {
        console.error('OAuth: No provider stored')
        return null
    }

    // Clear stored state
    sessionStorage.removeItem('oauth_state')
    sessionStorage.removeItem('oauth_provider')

    // Note: Token exchange should happen on a secure backend
    // This is a simplified example for demo purposes
    console.log(`OAuth callback received for ${provider} with code: ${code.substring(0, 10)}...`)

    // For demo, return mock user
    // In production, exchange code for token on backend, then fetch user info
    return {
        id: crypto.randomUUID(),
        email: `user@${provider}.com`,
        name: `${provider.charAt(0).toUpperCase() + provider.slice(1)} User`,
        provider,
    }
}

// Check if OAuth is configured
export function isOAuthConfigured(): { github: boolean; google: boolean } {
    return {
        github: !!OAUTH_CONFIG.github.clientId,
        google: !!OAUTH_CONFIG.google.clientId,
    }
}

// Get OAuth redirect URL for display
export function getOAuthRedirectUrl(): string {
    return `${window.location.origin}/auth/callback`
}
