/**
 * Activity Bar Component
 * The leftmost vertical strip in VS Code, navigation for Sidebar views.
 */

import {
    Files,
    Search,
    GitBranch,
    Bug,
    Boxes,
    MessageSquare,
    Settings,
    User,
    Brain
} from 'lucide-react'
import { useLayoutStore, ActivityBarItem } from '../../stores/layoutStore'

interface ActivityItemProps {
    id: ActivityBarItem
    icon: React.ReactNode
    label: string
}

export default function ActivityBar() {
    const { activeActivity, setActivity, sidebarVisible } = useLayoutStore()

    const activities: ActivityItemProps[] = [
        { id: 'explorer', icon: <Files className="w-6 h-6" strokeWidth={1.5} />, label: 'Explorer (Ctrl+Shift+E)' },
        { id: 'search', icon: <Search className="w-6 h-6" strokeWidth={1.5} />, label: 'Search (Ctrl+Shift+F)' },
        { id: 'git', icon: <GitBranch className="w-6 h-6" strokeWidth={1.5} />, label: 'Source Control (Ctrl+Shift+G)' },
        { id: 'debug', icon: <Bug className="w-6 h-6" strokeWidth={1.5} />, label: 'Run and Debug (Ctrl+Shift+D)' },
        { id: 'extensions', icon: <Boxes className="w-6 h-6" strokeWidth={1.5} />, label: 'Extensions (Ctrl+Shift+X)' },
        { id: 'chat', icon: <MessageSquare className="w-6 h-6" strokeWidth={1.5} />, label: 'Chat' },
    ]

    return (
        <div className="w-[48px] h-full bg-[#1e1e1e] flex flex-col justify-between border-r border-[#2b2b2b] select-none z-50">
            {/* Top Activities */}
            <div className="flex flex-col">
                {activities.map((item) => {
                    const isActive = activeActivity === item.id && sidebarVisible
                    return (
                        <div
                            key={item.id}
                            className={`
                                group relative w-[48px] h-[48px] flex items-center justify-center cursor-pointer
                                ${isActive ? 'text-white' : 'text-[#858585] hover:text-white'}
                            `}
                            onClick={() => setActivity(item.id)}
                            title={item.label}
                        >
                            {/* Active Indicator Border */}
                            {isActive && (
                                <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-[#007fd4]" />
                            )}

                            {item.icon}
                        </div>
                    )
                })}
            </div>

            {/* Bottom Activities */}
            <div className="flex flex-col pb-2">
                <div
                    className={`
                        group relative w-[48px] h-[48px] flex items-center justify-center cursor-pointer
                        ${activeActivity === 'ai' && sidebarVisible ? 'text-white' : 'text-[#858585] hover:text-white'}
                    `}
                    onClick={() => setActivity('ai')}
                    title="Nero AI"
                >
                    {activeActivity === 'ai' && sidebarVisible && (
                        <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-[#007fd4]" />
                    )}
                    <Brain className="w-6 h-6" strokeWidth={1.5} />
                </div>

                <div className="w-[48px] h-[48px] flex items-center justify-center cursor-pointer text-[#858585] hover:text-white">
                    <User className="w-6 h-6" strokeWidth={1.5} />
                </div>

                <div
                    className={`
                        group relative w-[48px] h-[48px] flex items-center justify-center cursor-pointer
                        ${activeActivity === 'settings' && sidebarVisible ? 'text-white' : 'text-[#858585] hover:text-white'}
                    `}
                    onClick={() => setActivity('settings')}
                    title="Manage"
                >
                    {activeActivity === 'settings' && sidebarVisible && (
                        <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-[#007fd4]" />
                    )}
                    <Settings className="w-6 h-6" strokeWidth={1.5} />
                </div>
            </div>
        </div>
    )
}
