import { FileCode, X, Circle } from 'lucide-react'
import { useRef } from 'react'

// Icons helpers
function getFileIcon(name: string) {
    const ext = name.split('.').pop()?.toLowerCase() || ''
    switch (ext) {
        case 'ts': case 'tsx': return <FileCode className="w-4 h-4 text-blue-400" />
        case 'js': case 'jsx': return <FileCode className="w-4 h-4 text-yellow-400" />
        case 'json': return <FileCode className="w-4 h-4 text-green-400" />
        case 'css': case 'scss': return <FileCode className="w-4 h-4 text-pink-400" />
        case 'html': return <FileCode className="w-4 h-4 text-orange-400" />
        case 'rs': return <FileCode className="w-4 h-4 text-orange-500" />
        default: return <FileCode className="w-4 h-4 text-gray-400" />
    }
}

interface FileTab {
    id: string
    name: string
    path: string
    isDirty: boolean
}

interface EditorTabsProps {
    files: FileTab[]
    activeFileId: string | null
    onTabSelect: (id: string) => void
    onTabClose: (id: string) => void
    onContextMenu: (e: React.MouseEvent, fileId: string) => void
    onReorder?: (fromIndex: number, toIndex: number) => void
}

export default function EditorTabs({
    files,
    activeFileId,
    onTabSelect,
    onTabClose,
    onContextMenu,
    onReorder
}: EditorTabsProps) {
    const dragItem = useRef<number | null>(null)
    const dragOverItem = useRef<number | null>(null)

    const handleDragStart = (position: number) => {
        dragItem.current = position
    }

    const handleDragEnter = (position: number) => {
        dragOverItem.current = position
    }

    const handleDragEnd = () => {
        if (dragItem.current !== null && dragOverItem.current !== null && onReorder) {
            onReorder(dragItem.current, dragOverItem.current)
        }
        dragItem.current = null
        dragOverItem.current = null
    }

    return (
        <div className="flex items-center bg-[#252526] h-[35px] overflow-x-auto scrollbar-none select-none">
            {files.map((file, index) => {
                const isActive = file.id === activeFileId
                return (
                    <div
                        key={file.id}
                        draggable
                        onDragStart={() => handleDragStart(index)}
                        onDragEnter={() => handleDragEnter(index)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => e.preventDefault()}
                        onClick={() => onTabSelect(file.id)}
                        onContextMenu={(e) => onContextMenu(e, file.id)}
                        className={`
                            group flex items-center h-full min-w-[120px] max-w-[200px] pl-3 pr-2 
                            border-r border-[#2b2b2b] cursor-pointer relative
                            ${isActive ? 'bg-[#1e1e1e] text-white' : 'bg-[#2d2d2d] text-[#969696] hover:bg-[#2d2d2d]'}
                        `}
                    >
                        {/* Top Active Border */}
                        {isActive && <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#007fd4]" />}

                        {/* Icon */}
                        <span className="mr-1.5 shrink-0 opacity-80">
                            {getFileIcon(file.name)}
                        </span>

                        {/* Name */}
                        <span className={`truncate text-[13px] mr-2 flex-1 ${file.isDirty ? 'text-[#e2c08d]' : ''}`}>
                            {file.name}
                        </span>

                        {/* Close / Dirty Indicator */}
                        <div className="w-[18px] h-[18px] flex items-center justify-center rounded hover:bg-[#4d4d4d]"
                            onClick={(e) => {
                                e.stopPropagation()
                                onTabClose(file.id)
                            }}
                        >
                            {file.isDirty ? (
                                <Circle className="w-2 h-2 text-white fill-white group-hover:hidden" />
                            ) : null}

                            <X className={`w-3.5 h-3.5 ${file.isDirty ? 'hidden group-hover:block' : 'opacity-0 group-hover:opacity-100'} transition-opacity`} />
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
