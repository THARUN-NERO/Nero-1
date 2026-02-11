import { GitBranch, Radio, XCircle, AlertTriangle, Bell } from 'lucide-react'
import { useEditorStore } from '../../stores/editorStore'

interface Project {
    id: string
    name: string
    description: string
    createdAt: Date
}

interface StatusBarProps {
    project: Project | null
}

export default function StatusBar({ project }: StatusBarProps) {
    const { activeFileId, openFiles } = useEditorStore()
    const activeFile = openFiles.find(f => f.id === activeFileId)

    return (
        <div className="flex items-center justify-between h-[22px] px-2 bg-[#007fd4] text-white text-[11px] select-none">
            {/* Left Section */}
            <div className="flex items-center gap-3">
                {/* Remote Indicator */}
                <div className="flex items-center gap-1 hover:bg-white/20 px-1 rounded cursor-pointer transition-colors" title="Open Remote Window">
                    <div className="bg-white text-[#007fd4] transform rotate-45 p-[1px] rounded-[1px]">
                        <span className="block w-2 h-2"></span>
                    </div>
                </div>

                {project && (
                    <div className="flex items-center gap-1 hover:bg-white/20 px-1 rounded cursor-pointer transition-colors">
                        <GitBranch className="w-3 h-3" strokeWidth={2} />
                        <span className="font-medium">main*</span>
                    </div>
                )}

                <div className="flex items-center gap-1 hover:bg-white/20 px-1 rounded cursor-pointer transition-colors group">
                    <XCircle className="w-3 h-3" />
                    <span>0</span>
                    <AlertTriangle className="w-3 h-3 ml-1" />
                    <span>0</span>
                </div>
            </div>

            {/* Right Section */}
            <div className="flex items-center gap-3">
                {activeFile && (
                    <>
                        <div className="flex items-center gap-1 hover:bg-white/20 px-1 rounded cursor-pointer transition-colors">
                            <span>Ln {1}, Col {1}</span>
                        </div>
                        <div className="flex items-center gap-1 hover:bg-white/20 px-1 rounded cursor-pointer transition-colors">
                            <span>UTF-8</span>
                        </div>
                        <div className="flex items-center gap-1 hover:bg-white/20 px-1 rounded cursor-pointer transition-colors">
                            <span>{activeFile.language === 'typescript' ? 'TypeScript' :
                                activeFile.language === 'javascript' ? 'JavaScript' :
                                    activeFile.language === 'rust' ? 'Rust' :
                                        activeFile.language} JSX</span>
                        </div>
                    </>
                )}

                <div className="flex items-center gap-1 hover:bg-white/20 px-1 rounded cursor-pointer transition-colors">
                    <Radio className="w-3 h-3" />
                    <span>Go Live</span>
                </div>

                <div className="flex items-center gap-1 hover:bg-white/20 px-1 rounded cursor-pointer transition-colors">
                    <Bell className="w-3 h-3" />
                </div>
            </div>
        </div>
    )
}
