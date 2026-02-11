import { X, Terminal, AlertCircle, Bug, FileOutput } from 'lucide-react'
import { useLayoutStore } from '../../stores/layoutStore'
import TerminalPanel from '../terminal/TerminalPanel'

export default function BottomPanel() {
    const {
        panelVisible,
        setPanelVisible,
        activePanelTab,
        setActivePanelTab
    } = useLayoutStore()

    if (!panelVisible) return null

    return (
        <div className="h-full flex flex-col bg-[#1e1e1e] border-t border-[#2b2b2b]">
            {/* Header / Tabs */}
            <div className="flex items-center justify-between px-2 h-[28px] select-none">
                <div className="flex items-center gap-1 h-full">
                    <Tab
                        id="problems"
                        label="Problems"
                        icon={<AlertCircle className="w-3.5 h-3.5" />}
                        active={activePanelTab === 'problems'}
                        onClick={() => setActivePanelTab('problems')}
                    />
                    <Tab
                        id="output"
                        label="Output"
                        icon={<FileOutput className="w-3.5 h-3.5" />}
                        active={activePanelTab === 'output'}
                        onClick={() => setActivePanelTab('output')}
                    />
                    <Tab
                        id="debug"
                        label="Debug Console"
                        icon={<Bug className="w-3.5 h-3.5" />}
                        active={activePanelTab === 'debug'}
                        onClick={() => setActivePanelTab('debug')}
                    />
                    <Tab
                        id="terminal"
                        label="Terminal"
                        icon={<Terminal className="w-3.5 h-3.5" />}
                        active={activePanelTab === 'terminal'}
                        onClick={() => setActivePanelTab('terminal')}
                    />
                </div>

                <div className="flex items-center gap-1">
                    <button
                        onClick={() => setPanelVisible(false)}
                        className="p-1 rounded hover:bg-[#2a2d2e] transition-colors text-[#cccccc]"
                        title="Close Panel"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden bg-[#1e1e1e]">
                {activePanelTab === 'terminal' && (
                    <TerminalPanel isOpen={true} onClose={() => { }} minimal={true} />
                )}
                {activePanelTab === 'output' && (
                    <div className="p-4 text-xs font-mono text-[#cccccc]">
                        [Info] Nero Language Server started.
                        <br />
                        [Info] Listing 4 files in workspace...
                    </div>
                )}
                {activePanelTab === 'problems' && (
                    <div className="p-4 text-xs text-[#cccccc] flex flex-col items-center justify-center h-full opacity-60">
                        <AlertCircle className="w-8 h-8 mb-2" />
                        <p>No problems have been detected in the workspace.</p>
                    </div>
                )}
                {activePanelTab === 'debug' && (
                    <div className="p-4 text-xs text-[#cccccc] flex flex-col items-center justify-center h-full opacity-60">
                        <Bug className="w-8 h-8 mb-2" />
                        <p>Debug session not active.</p>
                    </div>
                )}
            </div>
        </div>
    )
}

function Tab({ label, active, onClick }: { id: string, label: string, icon?: React.ReactNode, active: boolean, onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`
                h-full px-3 flex items-center gap-1.5 text-[11px] uppercase tracking-wide border-t-2 transition-colors
                ${active
                    ? 'border-[#007fd4] text-white'
                    : 'border-transparent text-[#969696] hover:text-[#cccccc]'}
            `}
        >
            {/* {icon} */}
            <span>{label}</span>
        </button>
    )
}
