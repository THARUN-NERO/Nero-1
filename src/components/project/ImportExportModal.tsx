import { useState, useRef } from 'react'
import { Upload, Download, X, FileArchive, Check, AlertCircle } from 'lucide-react'
import { importZip, exportZip, ImportResult } from '../../services/zipService'
import { useEditorStore } from '../../stores/editorStore'

interface ImportExportModalProps {
    isOpen: boolean
    onClose: () => void
    files: Map<string, string>
    projectName: string
}

export default function ImportExportModal({
    isOpen,
    onClose,
    files,
    projectName
}: ImportExportModalProps) {
    const [activeTab, setActiveTab] = useState<'import' | 'export'>('import')
    const [isProcessing, setIsProcessing] = useState(false)
    const [importResult, setImportResult] = useState<ImportResult | null>(null)
    const [exportSuccess, setExportSuccess] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const { openFile } = useEditorStore()

    if (!isOpen) return null

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        setIsProcessing(true)
        setImportResult(null)

        try {
            const result = await importZip(file)
            setImportResult(result)
        } catch (error) {
            setImportResult({
                success: false,
                files: [],
                errors: [(error as Error).message],
                projectName: '',
            })
        } finally {
            setIsProcessing(false)
        }
    }

    const handleImportConfirm = () => {
        if (!importResult?.success) return

        // Open all imported files
        importResult.files.forEach(file => {
            openFile({
                name: file.path.split('/').pop() || file.path,
                path: file.path,
                content: file.content,
                language: file.language,
            })
        })

        onClose()
    }

    const handleExport = async () => {
        setIsProcessing(true)
        setExportSuccess(false)

        try {
            const success = await exportZip(files, { projectName })
            setExportSuccess(success)
        } finally {
            setIsProcessing(false)
        }
    }

    const handleDrop = async (e: React.DragEvent) => {
        e.preventDefault()
        const file = e.dataTransfer.files[0]
        if (file?.name.endsWith('.zip')) {
            setIsProcessing(true)
            const result = await importZip(file)
            setImportResult(result)
            setIsProcessing(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
            <div
                className="bg-nero-sidebar rounded-xl border border-nero-border w-full max-w-lg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-nero-border">
                    <div className="flex items-center gap-2">
                        <FileArchive className="w-5 h-5 text-nero-accent" />
                        <h2 className="text-lg font-medium text-white">Import / Export</h2>
                    </div>
                    <button onClick={onClose} className="p-1 rounded hover:bg-nero-border">
                        <X className="w-5 h-5 text-nero-text-muted" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-nero-border">
                    <button
                        onClick={() => { setActiveTab('import'); setImportResult(null) }}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm transition-colors ${activeTab === 'import'
                                ? 'text-white border-b-2 border-nero-accent bg-nero-accent/10'
                                : 'text-nero-text-muted hover:text-white'
                            }`}
                    >
                        <Upload className="w-4 h-4" />
                        Import ZIP
                    </button>
                    <button
                        onClick={() => { setActiveTab('export'); setExportSuccess(false) }}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm transition-colors ${activeTab === 'export'
                                ? 'text-white border-b-2 border-nero-accent bg-nero-accent/10'
                                : 'text-nero-text-muted hover:text-white'
                            }`}
                    >
                        <Download className="w-4 h-4" />
                        Export ZIP
                    </button>
                </div>

                {/* Content */}
                <div className="p-4">
                    {activeTab === 'import' ? (
                        <div className="space-y-4">
                            {/* Drop zone */}
                            <div
                                onDrop={handleDrop}
                                onDragOver={(e) => e.preventDefault()}
                                className="border-2 border-dashed border-nero-border rounded-lg p-8 text-center hover:border-nero-accent transition-colors"
                            >
                                <Upload className="w-10 h-10 mx-auto mb-3 text-nero-text-muted" />
                                <p className="text-sm text-nero-text mb-2">
                                    Drag & drop a ZIP file here
                                </p>
                                <p className="text-xs text-nero-text-muted mb-4">
                                    or
                                </p>
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-4 py-2 bg-nero-accent hover:bg-nero-accent-hover text-white text-sm rounded-lg transition-colors"
                                    disabled={isProcessing}
                                >
                                    {isProcessing ? 'Processing...' : 'Browse Files'}
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".zip"
                                    onChange={handleFileSelect}
                                    className="hidden"
                                />
                            </div>

                            {/* Import result */}
                            {importResult && (
                                <div className={`rounded-lg p-4 ${importResult.success ? 'bg-green-500/10 border border-green-500/30' : 'bg-red-500/10 border border-red-500/30'
                                    }`}>
                                    <div className="flex items-center gap-2 mb-2">
                                        {importResult.success ? (
                                            <Check className="w-5 h-5 text-green-400" />
                                        ) : (
                                            <AlertCircle className="w-5 h-5 text-red-400" />
                                        )}
                                        <span className={`text-sm font-medium ${importResult.success ? 'text-green-400' : 'text-red-400'}`}>
                                            {importResult.success
                                                ? `Found ${importResult.files.length} files in "${importResult.projectName}"`
                                                : 'Import failed'}
                                        </span>
                                    </div>

                                    {importResult.errors.length > 0 && (
                                        <ul className="text-xs text-red-400 space-y-1 mb-2">
                                            {importResult.errors.map((err, i) => (
                                                <li key={i}>• {err}</li>
                                            ))}
                                        </ul>
                                    )}

                                    {importResult.success && importResult.files.length > 0 && (
                                        <>
                                            <div className="text-xs text-nero-text-muted mb-2 max-h-32 overflow-y-auto">
                                                {importResult.files.slice(0, 10).map((f, i) => (
                                                    <div key={i} className="py-0.5">{f.path}</div>
                                                ))}
                                                {importResult.files.length > 10 && (
                                                    <div className="py-0.5 text-nero-accent">
                                                        +{importResult.files.length - 10} more files
                                                    </div>
                                                )}
                                            </div>
                                            <button
                                                onClick={handleImportConfirm}
                                                className="w-full mt-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white text-sm rounded-lg transition-colors"
                                            >
                                                Import All Files
                                            </button>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* Export info */}
                            <div className="bg-nero-bg rounded-lg p-4">
                                <div className="flex items-center gap-3 mb-3">
                                    <FileArchive className="w-8 h-8 text-nero-accent" />
                                    <div>
                                        <p className="text-sm font-medium text-white">{projectName || 'Project'}.zip</p>
                                        <p className="text-xs text-nero-text-muted">{files.size} files</p>
                                    </div>
                                </div>

                                {files.size > 0 ? (
                                    <div className="text-xs text-nero-text-muted max-h-32 overflow-y-auto border-t border-nero-border pt-2 mt-2">
                                        {Array.from(files.keys()).slice(0, 10).map((path, i) => (
                                            <div key={i} className="py-0.5">{path}</div>
                                        ))}
                                        {files.size > 10 && (
                                            <div className="py-0.5 text-nero-accent">
                                                +{files.size - 10} more files
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-xs text-nero-text-muted">No files to export</p>
                                )}
                            </div>

                            {/* Export button */}
                            <button
                                onClick={handleExport}
                                disabled={isProcessing || files.size === 0}
                                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-nero-accent hover:bg-nero-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors"
                            >
                                {isProcessing ? (
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                ) : exportSuccess ? (
                                    <>
                                        <Check className="w-4 h-4" />
                                        Downloaded!
                                    </>
                                ) : (
                                    <>
                                        <Download className="w-4 h-4" />
                                        Export as ZIP
                                    </>
                                )}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
