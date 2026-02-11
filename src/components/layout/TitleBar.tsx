import { useState, useEffect } from 'react'
import { Minimize2, X, Search, Square, Minus } from 'lucide-react'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { useLayoutStore } from '../../stores/layoutStore'

export default function TitleBar() {
    const [isMaximized, setIsMaximized] = useState(false)
    const { setCommandPaletteVisible } = useLayoutStore()

    useEffect(() => {
        const checkMaximized = async () => {
            // Basic check, might need event listener in real Tauri app
            const win = getCurrentWindow()
            const maximized = await win.isMaximized()
            setIsMaximized(maximized)
        }
        checkMaximized()

        // Listen for resize/maximize if possible, but for now just initial check
    }, [])

    const toggleMaximize = async () => {
        const win = getCurrentWindow()
        await win.toggleMaximize()
        const maximized = await win.isMaximized()
        setIsMaximized(maximized)
    }

    const minimize = () => getCurrentWindow().minimize()
    const close = () => getCurrentWindow().close()

    return (
        <div data-tauri-drag-region className="h-[30px] bg-[#1e1e1e] flex items-center justify-between select-none text-[13px] border-b border-[#2b2b2b] shrink-0">
            {/* Left: Icon & Menus */}
            <div className="flex items-center h-full px-2">
                <div className="mr-3 flex items-center justify-center w-5 h-5 bg-blue-600 rounded-sm text-white font-bold text-xs" title="Nero">
                    N
                </div>

                {/* Mock Menu Bar */}
                <div className="flex items-center">
                    {['File', 'Edit', 'Selection', 'View', 'Go', 'Run', 'Terminal', 'Help'].map(menu => (
                        <div key={menu} className="px-2 py-1 text-[#cccccc] hover:bg-[#3c3c3c] rounded cursor-pointer transition-colors text-[13px]">
                            {menu}
                        </div>
                    ))}
                </div>
            </div>

            {/* Center: Command Palette Trigger */}
            <div data-tauri-drag-region className="flex-1 flex justify-center items-center h-full">
                {/* Drag region should be everywhere except interactive elements, 
                     but putting it on container works if children stop propagation or are small */}
                <button
                    onClick={() => setCommandPaletteVisible(true)}
                    className="flex items-center gap-2 bg-[#2b2b2b] hover:bg-[#3c3c3c] border border-[#3c3c3c] rounded-md px-2 py-0.5 w-[400px] max-w-[50vw] text-[#858585] text-xs transition-colors"
                >
                    <Search className="w-3.5 h-3.5" />
                    <span>Nero - Project Builder</span>
                    <span className="ml-auto opacity-50 text-[10px]">Ctrl+K</span>
                </button>
            </div>

            {/* Right: Layout Controls & Window Controls */}
            <div className="flex items-center h-full">
                {/* Layout Toggles (Sidebar/Panel) could go here like VS Code new layout */}

                {/* Window Controls */}
                <div className="flex items-center h-full ml-2">
                    <button
                        onClick={minimize}
                        className="h-full px-3 hover:bg-[#3c3c3c] text-[#cccccc] flex items-center justify-center transition-colors"
                        title="Minimize"
                    >
                        <Minus className="w-4 h-4" />
                    </button>
                    <button
                        onClick={toggleMaximize}
                        className="h-full px-3 hover:bg-[#3c3c3c] text-[#cccccc] flex items-center justify-center transition-colors"
                        title={isMaximized ? "Restore" : "Maximize"}
                    >
                        {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Square className="w-3 h-3" />}
                    </button>
                    <button
                        onClick={close}
                        className="h-full px-3 hover:bg-[#e81123] hover:text-white text-[#cccccc] flex items-center justify-center transition-colors"
                        title="Close"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    )
}
