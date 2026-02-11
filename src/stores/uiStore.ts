import { create } from 'zustand'

type Theme = 'dark' | 'light'
type SidebarPanel = 'chat' | 'files'

interface UIState {
    theme: Theme
    sidebarOpen: boolean
    sidebarWidth: number
    activePanel: SidebarPanel
    commandPaletteOpen: boolean
    settingsOpen: boolean

    // Actions
    setTheme: (theme: Theme) => void
    toggleTheme: () => void
    setSidebarOpen: (open: boolean) => void
    toggleSidebar: () => void
    setSidebarWidth: (width: number) => void
    setActivePanel: (panel: SidebarPanel) => void
    setCommandPaletteOpen: (open: boolean) => void
    setSettingsOpen: (open: boolean) => void
}

export const useUIStore = create<UIState>()((set) => ({
    theme: 'dark',
    sidebarOpen: true,
    sidebarWidth: 280,
    activePanel: 'chat',
    commandPaletteOpen: false,
    settingsOpen: false,

    setTheme: (theme) => set({ theme }),

    toggleTheme: () => set((state) => ({
        theme: state.theme === 'dark' ? 'light' : 'dark'
    })),

    setSidebarOpen: (open) => set({ sidebarOpen: open }),

    toggleSidebar: () => set((state) => ({
        sidebarOpen: !state.sidebarOpen
    })),

    setSidebarWidth: (width) => set({ sidebarWidth: width }),

    setActivePanel: (panel) => set({ activePanel: panel }),

    setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

    setSettingsOpen: (open) => set({ settingsOpen: open }),
}))
