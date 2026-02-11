/**
 * Side Panel Container
 * Replaces the old Sidebar. Resizable container for Explorer, Search, Git, etc.
 */

import { useLayoutStore } from '../../stores/layoutStore'
import Sidebar from './Sidebar' // The file explorer
import SearchPanel from '../search/SearchPanel'
import GitPanel from '../git/GitPanel'
import ChatPanel from '../chat/ChatPanel'
import { useMemo } from 'react'

export default function SidePanel() {
    const { activeActivity, sidebarVisible } = useLayoutStore()

    // Mock git files for now
    const gitFiles = useMemo(() => [
        { path: 'src/App.tsx', status: 'modified' as const, staged: false },
    ], [])

    if (!sidebarVisible || !activeActivity) return null

    return (
        <div className="h-full flex flex-col bg-[#252526] border-r border-[#2b2b2b]">
            <div className="px-5 py-2.5 text-xs font-medium text-[#bbbbbb] uppercase tracking-wide border-b border-[#2b2b2b] flex justify-between items-center">
                <span>{activeActivity === 'explorer' ? 'Explorer' :
                    activeActivity === 'search' ? 'Search' :
                        activeActivity === 'git' ? 'Source Control' :
                            activeActivity === 'chat' ? 'Nero Chat' :
                                activeActivity === 'debug' ? 'Run and Debug' :
                                    activeActivity}</span>
                <div className="flex gap-1">
                    {/* Windows controls or actions would go here */}
                </div>
            </div>

            <div className="flex-1 overflow-hidden">
                {activeActivity === 'explorer' && <Sidebar />}
                {activeActivity === 'search' && <SearchPanel files={new Map()} />}
                {activeActivity === 'git' && (
                    <GitPanel
                        files={gitFiles}
                        currentBranch="main"
                        onStage={(path) => console.log('Stage:', path)}
                        onUnstage={(path) => console.log('Unstage:', path)}
                        onCommit={(msg) => console.log('Commit:', msg)}
                        onPush={() => console.log('Push')}
                        onPull={() => console.log('Pull')}
                        onRefresh={() => console.log('Refresh')}
                    />
                )}
                {activeActivity === 'chat' && <ChatPanel project={null} />}
                {activeActivity === 'debug' && (
                    <div className="p-4 text-center text-[#cccccc] text-xs">
                        Debug configuration not yet available.
                    </div>
                )}
                {activeActivity === 'extensions' && (
                    <div className="p-4 text-center text-[#cccccc] text-xs">
                        Marketplace integration soon.
                    </div>
                )}
            </div>
        </div>
    )
}
