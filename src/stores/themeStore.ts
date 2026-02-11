import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'dark' | 'light' | 'system'

interface ThemeColors {
    bg: string
    sidebar: string
    border: string
    text: string
    textMuted: string
    accent: string
    accentHover: string
}

const themes: Record<'dark' | 'light', ThemeColors> = {
    dark: {
        bg: '#1e1e1e',
        sidebar: '#252526',
        border: '#3c3c3c',
        text: '#cccccc',
        textMuted: '#808080',
        accent: '#007acc',
        accentHover: '#0098ff',
    },
    light: {
        bg: '#ffffff',
        sidebar: '#f3f3f3',
        border: '#e0e0e0',
        text: '#333333',
        textMuted: '#666666',
        accent: '#0066b8',
        accentHover: '#005a9e',
    },
}

interface ThemeState {
    theme: Theme
    resolvedTheme: 'dark' | 'light'
    colors: ThemeColors

    setTheme: (theme: Theme) => void
    toggleTheme: () => void
}

function getSystemTheme(): 'dark' | 'light' {
    if (typeof window !== 'undefined') {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return 'dark'
}

export const useThemeStore = create<ThemeState>()(
    persist(
        (set, get) => ({
            theme: 'dark',
            resolvedTheme: 'dark',
            colors: themes.dark,

            setTheme: (theme) => {
                const resolved = theme === 'system' ? getSystemTheme() : theme
                set({
                    theme,
                    resolvedTheme: resolved,
                    colors: themes[resolved],
                })

                // Update CSS variables
                applyTheme(resolved)
            },

            toggleTheme: () => {
                const current = get().resolvedTheme
                const next = current === 'dark' ? 'light' : 'dark'
                set({
                    theme: next,
                    resolvedTheme: next,
                    colors: themes[next],
                })
                applyTheme(next)
            },
        }),
        {
            name: 'nero-theme',
            partialize: (state) => ({ theme: state.theme }),
            onRehydrateStorage: () => (state) => {
                if (state) {
                    const resolved = state.theme === 'system' ? getSystemTheme() : state.theme
                    state.resolvedTheme = resolved
                    state.colors = themes[resolved]
                    applyTheme(resolved)
                }
            },
        }
    )
)

function applyTheme(theme: 'dark' | 'light') {
    const root = document.documentElement
    const colors = themes[theme]

    root.style.setProperty('--nero-bg', colors.bg)
    root.style.setProperty('--nero-sidebar', colors.sidebar)
    root.style.setProperty('--nero-border', colors.border)
    root.style.setProperty('--nero-text', colors.text)
    root.style.setProperty('--nero-text-muted', colors.textMuted)
    root.style.setProperty('--nero-accent', colors.accent)
    root.style.setProperty('--nero-accent-hover', colors.accentHover)

    // Update body class
    if (theme === 'dark') {
        document.body.classList.add('dark')
        document.body.classList.remove('light')
    } else {
        document.body.classList.add('light')
        document.body.classList.remove('dark')
    }
}

// Listen for system theme changes
if (typeof window !== 'undefined') {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        const state = useThemeStore.getState()
        if (state.theme === 'system') {
            const resolved = e.matches ? 'dark' : 'light'
            useThemeStore.setState({
                resolvedTheme: resolved,
                colors: themes[resolved],
            })
            applyTheme(resolved)
        }
    })
}
