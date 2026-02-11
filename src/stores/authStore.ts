import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
    id: string
    email: string
    name: string
    avatar?: string
    createdAt: Date
}

interface AuthState {
    user: User | null
    isAuthenticated: boolean
    isLoading: boolean
    error: string | null

    // Actions
    login: (email: string, password: string) => Promise<boolean>
    register: (email: string, password: string, name: string) => Promise<boolean>
    logout: () => void
    updateProfile: (updates: Partial<User>) => void
    clearError: () => void
}

// Simple hash function for demo (use bcrypt in production with Tauri backend)
async function hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder()
    const data = encoder.encode(password)
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

// Local storage for users (in production, use SQLite via Tauri)
function getStoredUsers(): Map<string, { hash: string; user: User }> {
    try {
        const stored = localStorage.getItem('nero-users')
        if (stored) {
            const parsed = JSON.parse(stored)
            return new Map(Object.entries(parsed))
        }
    } catch { }
    return new Map()
}

function storeUser(email: string, hash: string, user: User) {
    const users = getStoredUsers()
    users.set(email.toLowerCase(), { hash, user })
    localStorage.setItem('nero-users', JSON.stringify(Object.fromEntries(users)))
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            error: null,

            login: async (email, password) => {
                set({ isLoading: true, error: null })

                try {
                    // Simulate network delay
                    await new Promise(r => setTimeout(r, 500))

                    const users = getStoredUsers()
                    const stored = users.get(email.toLowerCase())

                    if (!stored) {
                        set({ isLoading: false, error: 'User not found' })
                        return false
                    }

                    const hash = await hashPassword(password)
                    if (hash !== stored.hash) {
                        set({ isLoading: false, error: 'Invalid password' })
                        return false
                    }

                    set({
                        user: stored.user,
                        isAuthenticated: true,
                        isLoading: false,
                        error: null,
                    })
                    return true
                } catch (err) {
                    set({ isLoading: false, error: 'Login failed' })
                    return false
                }
            },

            register: async (email, password, name) => {
                set({ isLoading: true, error: null })

                try {
                    await new Promise(r => setTimeout(r, 500))

                    const users = getStoredUsers()
                    if (users.has(email.toLowerCase())) {
                        set({ isLoading: false, error: 'Email already registered' })
                        return false
                    }

                    if (password.length < 6) {
                        set({ isLoading: false, error: 'Password must be at least 6 characters' })
                        return false
                    }

                    const hash = await hashPassword(password)
                    const user: User = {
                        id: crypto.randomUUID(),
                        email: email.toLowerCase(),
                        name,
                        createdAt: new Date(),
                    }

                    storeUser(email, hash, user)

                    set({
                        user,
                        isAuthenticated: true,
                        isLoading: false,
                        error: null,
                    })
                    return true
                } catch (err) {
                    set({ isLoading: false, error: 'Registration failed' })
                    return false
                }
            },

            logout: () => {
                set({
                    user: null,
                    isAuthenticated: false,
                    error: null,
                })
            },

            updateProfile: (updates) => {
                const current = get().user
                if (!current) return

                const updated = { ...current, ...updates }
                set({ user: updated })

                // Update stored user
                const users = getStoredUsers()
                const stored = users.get(current.email)
                if (stored) {
                    storeUser(current.email, stored.hash, updated)
                }
            },

            clearError: () => set({ error: null }),
        }),
        {
            name: 'nero-auth',
            partialize: (state) => ({
                user: state.user,
                isAuthenticated: state.isAuthenticated,
            }),
        }
    )
)
