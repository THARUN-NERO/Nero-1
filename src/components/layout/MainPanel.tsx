import { Code2, Play, FileCode, GitBranch } from 'lucide-react'
import EditorPanel from '../editor/EditorPanel'
import { useEditorStore } from '../../stores/editorStore'

interface Project {
    id: string
    name: string
    description: string
    createdAt: Date
}

interface MainPanelProps {
    project: Project | null
}

export default function MainPanel({ project }: MainPanelProps) {
    const {
        openFiles,
        activeFileId,
        closeFile,
        setActiveFile,
        updateFileContent,
        saveFile,
        openFile
    } = useEditorStore()

    // Demo: Add a sample file when project is created
    const handleQuickStart = () => {
        openFile({
            name: 'App.tsx',
            path: 'src/App.tsx',
            content: `import { useState } from 'react'

export default function App() {
  const [count, setCount] = useState(0)

  return (
    <div className="app">
      <h1>Welcome to Your New App</h1>
      <button onClick={() => setCount(c => c + 1)}>
        Count: {count}
      </button>
    </div>
  )
}`,
            language: 'tsx',
        })
    }

    // If files are open, show the editor
    if (openFiles.length > 0) {
        return (
            <EditorPanel
                files={openFiles}
                activeFileId={activeFileId}
                onTabClose={closeFile}
                onTabSelect={setActiveFile}
                onFileChange={updateFileContent}
                onFileSave={saveFile}
            />
        )
    }

    // Welcome screen when no project
    if (!project) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center bg-nero-bg p-8">
                <div className="max-w-md text-center">
                    {/* Logo */}
                    <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-nero-accent to-indigo-600 flex items-center justify-center shadow-2xl shadow-nero-accent/20">
                        <span className="text-white font-bold text-4xl">N</span>
                    </div>

                    <h1 className="text-2xl font-bold text-white mb-3">
                        Welcome to Nero
                    </h1>
                    <p className="text-nero-text-muted mb-8">
                        Your AI-powered project builder. Describe what you're building,
                        paste code from anywhere, and let Nero organize everything.
                    </p>

                    {/* Quick Actions */}
                    <div className="grid grid-cols-2 gap-3 mb-8">
                        <button
                            onClick={handleQuickStart}
                            className="flex items-center gap-3 p-4 bg-nero-sidebar border border-nero-border rounded-lg hover:border-nero-accent transition-colors text-left"
                        >
                            <div className="p-2 rounded-lg bg-nero-accent/10">
                                <Code2 className="w-5 h-5 text-nero-accent" />
                            </div>
                            <div>
                                <div className="text-sm font-medium text-white">New Project</div>
                                <div className="text-xs text-nero-text-muted">Start building</div>
                            </div>
                        </button>

                        <button
                            onClick={handleQuickStart}
                            className="flex items-center gap-3 p-4 bg-nero-sidebar border border-nero-border rounded-lg hover:border-nero-accent transition-colors text-left"
                        >
                            <div className="p-2 rounded-lg bg-green-500/10">
                                <Play className="w-5 h-5 text-green-400" />
                            </div>
                            <div>
                                <div className="text-sm font-medium text-white">Quick Start</div>
                                <div className="text-xs text-nero-text-muted">Tutorial</div>
                            </div>
                        </button>

                        <button className="flex items-center gap-3 p-4 bg-nero-sidebar border border-nero-border rounded-lg hover:border-nero-accent transition-colors text-left">
                            <div className="p-2 rounded-lg bg-yellow-500/10">
                                <FileCode className="w-5 h-5 text-yellow-400" />
                            </div>
                            <div>
                                <div className="text-sm font-medium text-white">Import</div>
                                <div className="text-xs text-nero-text-muted">ZIP or folder</div>
                            </div>
                        </button>

                        <button className="flex items-center gap-3 p-4 bg-nero-sidebar border border-nero-border rounded-lg hover:border-nero-accent transition-colors text-left">
                            <div className="p-2 rounded-lg bg-purple-500/10">
                                <GitBranch className="w-5 h-5 text-purple-400" />
                            </div>
                            <div>
                                <div className="text-sm font-medium text-white">From Git</div>
                                <div className="text-xs text-nero-text-muted">Clone repo</div>
                            </div>
                        </button>
                    </div>

                    {/* Keyboard Shortcuts */}
                    <div className="text-xs text-nero-text-muted">
                        <span className="inline-flex items-center gap-1.5">
                            <kbd className="px-1.5 py-0.5 bg-nero-sidebar border border-nero-border rounded text-xs">Ctrl</kbd>
                            <span>+</span>
                            <kbd className="px-1.5 py-0.5 bg-nero-sidebar border border-nero-border rounded text-xs">N</kbd>
                            <span className="ml-2">New Project</span>
                        </span>
                        <span className="mx-4">|</span>
                        <span className="inline-flex items-center gap-1.5">
                            <kbd className="px-1.5 py-0.5 bg-nero-sidebar border border-nero-border rounded text-xs">Ctrl</kbd>
                            <span>+</span>
                            <kbd className="px-1.5 py-0.5 bg-nero-sidebar border border-nero-border rounded text-xs">K</kbd>
                            <span className="ml-2">Command Palette</span>
                        </span>
                    </div>
                </div>
            </div>
        )
    }

    // Project is open but no files selected
    return (
        <div className="flex-1 flex flex-col items-center justify-center bg-nero-bg p-8">
            <FileCode className="w-16 h-16 text-nero-text-muted mb-4" />
            <p className="text-nero-text-muted text-center">
                Select a file from the sidebar<br />
                or paste code in the chat
            </p>
        </div>
    )
}
