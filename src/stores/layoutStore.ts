/**
 * Layout Store
 * Manages the visibility and state of the IDE's main layout components.
 * Concepts mapped to VS Code:
 * - Activity Bar: Leftmost strip (Explorer, Search, Git, Extensions)
 * - Side Bar: Content panel next to activity bar (File Tree, Search Results)
 * - Panel: Bottom area (Terminal, Output, Debug)
 * - Auxiliary Bar: Right side panel (optional, future use)
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ActivityBarItem = 'explorer' | 'search' | 'git' | 'debug' | 'extensions' | 'chat' | 'settings' | 'ai'

interface LayoutState {
    // Activity Bar
    activeActivity: ActivityBarItem | null
    sidebarVisible: boolean

    // Bottom Panel
    panelVisible: boolean
    activePanelTab: 'terminal' | 'output' | 'problems' | 'debug'

    // Aux Bar (Right)
    auxBarVisible: boolean

    // Command Palette
    commandPaletteVisible: boolean

    // Layout Sizes (for restoration)
    sidebarWidth: number
    panelHeight: number

    // Actions
    setActivity: (activity: ActivityBarItem | null) => void
    toggleSidebar: () => void
    setPanelVisible: (visible: boolean) => void
    togglePanel: () => void
    setActivePanelTab: (tab: 'terminal' | 'output' | 'problems' | 'debug') => void
    setSidebarWidth: (width: number) => void
    setPanelHeight: (height: number) => void
    setCommandPaletteVisible: (visible: boolean) => void
    toggleCommandPalette: () => void
}

export const useLayoutStore = create<LayoutState>()(
    persist(
        (set, get) => ({
            activeActivity: 'explorer',
            sidebarVisible: true,

            panelVisible: true,
            activePanelTab: 'terminal',

            auxBarVisible: false,
            commandPaletteVisible: false,

            sidebarWidth: 300,
            panelHeight: 300,

            setActivity: (activity) => {
                const { activeActivity, sidebarVisible } = get()

                // If clicking the same activity, toggle sidebar visibility
                if (activity === activeActivity) {
                    set({ sidebarVisible: !sidebarVisible })
                } else {
                    // If clicking new activity, ensure sidebar is open
                    set({ activeActivity: activity, sidebarVisible: true })
                }
            },

            toggleSidebar: () => set((state) => ({ sidebarVisible: !state.sidebarVisible })),
            setPanelVisible: (visible) => set({ panelVisible: visible }),
            togglePanel: () => set((state) => ({ panelVisible: !state.panelVisible })),
            setActivePanelTab: (tab) => set({ activePanelTab: tab, panelVisible: true }),
            setSidebarWidth: (width) => set({ sidebarWidth: width }),
            setPanelHeight: (height) => set({ panelHeight: height }),
            setCommandPaletteVisible: (visible) => set({ commandPaletteVisible: visible }),
            toggleCommandPalette: () => set((state) => ({ commandPaletteVisible: !state.commandPaletteVisible })),
        }),
        {
            name: 'nero-layout-storage',
        }
    )
)
