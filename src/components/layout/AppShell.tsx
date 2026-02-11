/**
 * App Shell
 * Main application layout using VS Code-like architecture with custom TitleBar.
 * Structure: TitleBar | (ActivityBar | Sidebar | Main Editor | Aux Bar) | StatusBar
 */

import { useEffect, useState } from 'react'
import { Panel, Group, Separator } from 'react-resizable-panels'
import { useLayoutStore } from '../../stores/layoutStore'
import { useEditorStore } from '../../stores/editorStore'
import { initKeyboardShortcuts, DEFAULT_SHORTCUTS, useShortcut } from '../../services/keyboardShortcuts'

// Components
import TitleBar from './TitleBar'
import ActivityBar from './ActivityBar'
import SidePanel from './SidePanel'
import MainPanel from './MainPanel'
import BottomPanel from './BottomPanel'
import StatusBar from './StatusBar'
import SettingsPanel from '../settings/SettingsPanel'
import CommandPalette from '../ui/CommandPalette'
import LightBrainSettings from '../settings/LightBrainSettings'
import OnboardingWizard, { ProjectConfig } from '../onboarding/OnboardingWizard'

// Types
interface Project {
    id: string
    name: string
    description: string
    createdAt: Date
}

export default function AppShell() {
    // Stores
    const {
        sidebarVisible,
        toggleSidebar,
        panelVisible,
        toggleCommandPalette,
    } = useLayoutStore()

    const { openFiles, saveFile, activeFileId } = useEditorStore()

    // Local State
    const [currentProject, setCurrentProject] = useState<Project | null>(null)
    const [showSettings, setShowSettings] = useState(false)
    const [showOnboarding, setShowOnboarding] = useState(false)
    const [showLightBrain, setShowLightBrain] = useState(false)

    // Shortcuts
    useEffect(() => {
        initKeyboardShortcuts()
    }, [])

    useShortcut(DEFAULT_SHORTCUTS.toggleSidebar, toggleSidebar, [toggleSidebar])
    useShortcut(DEFAULT_SHORTCUTS.save, () => {
        const activeFile = openFiles.find(f => f.id === activeFileId)
        if (activeFile) saveFile(activeFile.id)
    }, [activeFileId, openFiles, saveFile])

    // Command Palette Shortcuts
    useShortcut(DEFAULT_SHORTCUTS.commandPalette, toggleCommandPalette, [toggleCommandPalette])
    // @ts-ignore - commandPaletteQuick might check valid keys
    useShortcut(DEFAULT_SHORTCUTS.commandPaletteQuick, toggleCommandPalette, [toggleCommandPalette])

    const handleOnboardingComplete = (config: ProjectConfig) => {
        setCurrentProject({
            id: crypto.randomUUID(),
            name: config.projectName,
            description: config.description,
            createdAt: new Date()
        })
    }

    return (
        <div className="flex flex-col h-screen bg-[#1e1e1e] text-[#cccccc] overflow-hidden select-none border border-[#333]">
            {/* Added border for window definition since decorations are off */}

            {/* Custom Title Bar */}
            <TitleBar />

            {/* Main Layout Area */}
            <div className="flex-1 flex overflow-hidden">
                {/* Activity Bar (Fixed width) */}
                <ActivityBar />

                {/* Resizable Content Area */}
                <Group
                    orientation="horizontal"
                    id="nero-main-layout"
                    // @ts-ignore - autoSaveId vs autoSave version mismatch handling
                    autoSaveId="nero-main-layout"
                >
                    {/* Sidebar Panel */}
                    {sidebarVisible && (
                        <>
                            <Panel
                                defaultSize={25}
                                minSize={20}
                                maxSize={50}
                                id="sidebar"
                            >
                                <SidePanel />
                            </Panel>
                            <Separator className="w-[1px] bg-[#2b2b2b] hover:bg-[#007fd4] transition-colors" />
                        </>
                    )}

                    {/* Main Editor Area + Bottom Panel */}
                    <Panel id="main">
                        <Group
                            orientation="vertical"
                            id="nero-vertical-layout"
                            // @ts-ignore
                            autoSaveId="nero-vertical-layout"
                        >
                            {/* Editor */}
                            <Panel id="editor" minSize={20}>
                                <MainPanel project={currentProject} />
                            </Panel>

                            {/* Bottom Panel */}
                            {panelVisible && (
                                <>
                                    <Separator className="h-[1px] bg-[#2b2b2b] hover:bg-[#007fd4] transition-colors" />
                                    <Panel id="bottom" defaultSize={30} minSize={10}>
                                        <BottomPanel />
                                    </Panel>
                                </>
                            )}
                        </Group>
                    </Panel>
                </Group>
            </div>

            {/* Status Bar */}
            <StatusBar project={currentProject} />

            {/* Modals/Overlays */}
            <CommandPalette />
            <SettingsPanel isOpen={showSettings} onClose={() => setShowSettings(false)} />
            <LightBrainSettings isOpen={showLightBrain} onClose={() => setShowLightBrain(false)} />
            <OnboardingWizard
                isOpen={showOnboarding}
                onClose={() => setShowOnboarding(false)}
                onComplete={handleOnboardingComplete}
            />
        </div>
    )
}
