import { useState, useCallback, useEffect } from 'react'
import { Search, X, FileCode, ChevronRight } from 'lucide-react'
import { searchFiles, SearchResult, SearchOptions } from '../../services/searchService'
import { useEditorStore } from '../../stores/editorStore'

interface SearchPanelProps {
    files: Map<string, string>
    onClose?: () => void
}

export default function SearchPanel({ files, onClose }: SearchPanelProps) {
    const [query, setQuery] = useState('')
    const [results, setResults] = useState<SearchResult[]>([])
    const [isSearching, setIsSearching] = useState(false)
    const [options, setOptions] = useState<SearchOptions>({
        caseSensitive: false,
        wholeWord: false,
        regex: false,
        maxResults: 100,
    })

    const { openFile } = useEditorStore()

    // Debounced search
    useEffect(() => {
        if (!query.trim()) {
            setResults([])
            return
        }

        setIsSearching(true)
        const timeout = setTimeout(() => {
            const searchResults = searchFiles(files, query, options)
            setResults(searchResults)
            setIsSearching(false)
        }, 150)

        return () => clearTimeout(timeout)
    }, [query, files, options])

    const handleResultClick = useCallback((result: SearchResult) => {
        const content = files.get(result.filePath) || ''
        const fileName = result.filePath.split('/').pop() || result.filePath

        openFile({
            name: fileName,
            path: result.filePath,
            content,
            language: result.language,
        })
    }, [files, openFile])

    const toggleOption = useCallback((key: keyof SearchOptions) => {
        setOptions(prev => ({ ...prev, [key]: !prev[key] }))
    }, [])

    // Group results by file
    const groupedResults = results.reduce((acc, result) => {
        if (!acc.has(result.filePath)) {
            acc.set(result.filePath, [])
        }
        acc.get(result.filePath)!.push(result)
        return acc
    }, new Map<string, SearchResult[]>())

    return (
        <div className="flex flex-col h-full bg-nero-sidebar">
            {/* Header */}
            <div className="flex items-center gap-2 px-3 py-2 border-b border-nero-border">
                <Search className="w-4 h-4 text-nero-text-muted" />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search in files..."
                    className="flex-1 bg-transparent border-none text-white text-sm placeholder-nero-text-muted focus:outline-none"
                    autoFocus
                />
                {query && (
                    <button
                        onClick={() => setQuery('')}
                        className="p-0.5 rounded hover:bg-nero-border"
                    >
                        <X className="w-3 h-3 text-nero-text-muted" />
                    </button>
                )}
                {onClose && (
                    <button onClick={onClose} className="p-1 rounded hover:bg-nero-border">
                        <X className="w-4 h-4 text-nero-text-muted" />
                    </button>
                )}
            </div>

            {/* Options */}
            <div className="flex items-center gap-3 px-3 py-1.5 border-b border-nero-border text-xs">
                <button
                    onClick={() => toggleOption('caseSensitive')}
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded ${options.caseSensitive ? 'bg-nero-accent text-white' : 'text-nero-text-muted hover:text-white'
                        }`}
                    title="Case Sensitive"
                >
                    Aa
                </button>
                <button
                    onClick={() => toggleOption('wholeWord')}
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded ${options.wholeWord ? 'bg-nero-accent text-white' : 'text-nero-text-muted hover:text-white'
                        }`}
                    title="Whole Word"
                >
                    ab
                </button>
                <button
                    onClick={() => toggleOption('regex')}
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded ${options.regex ? 'bg-nero-accent text-white' : 'text-nero-text-muted hover:text-white'
                        }`}
                    title="Use Regular Expression"
                >
                    .*
                </button>
                <div className="flex-1" />
                {results.length > 0 && (
                    <span className="text-nero-text-muted">
                        {results.length} result{results.length !== 1 ? 's' : ''}
                        {results.length >= (options.maxResults || 100) && '+'}
                    </span>
                )}
            </div>

            {/* Results */}
            <div className="flex-1 overflow-y-auto">
                {isSearching ? (
                    <div className="flex items-center justify-center py-8">
                        <div className="w-5 h-5 border-2 border-nero-accent border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : query && results.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-nero-text-muted text-sm">
                        <Search className="w-8 h-8 mb-2 opacity-50" />
                        No results found
                    </div>
                ) : (
                    <div className="divide-y divide-nero-border">
                        {Array.from(groupedResults).map(([filePath, fileResults]) => (
                            <FileResultGroup
                                key={filePath}
                                filePath={filePath}
                                results={fileResults}
                                query={query}
                                onResultClick={handleResultClick}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

interface FileResultGroupProps {
    filePath: string
    results: SearchResult[]
    query: string
    onResultClick: (result: SearchResult) => void
}

function FileResultGroup({ filePath, results, query, onResultClick }: FileResultGroupProps) {
    const [expanded, setExpanded] = useState(true)
    const fileName = filePath.split('/').pop() || filePath
    const dirPath = filePath.split('/').slice(0, -1).join('/')

    return (
        <div>
            {/* File header */}
            <button
                onClick={() => setExpanded(!expanded)}
                className="flex items-center gap-2 w-full px-3 py-1.5 hover:bg-nero-border/50 text-left"
            >
                <ChevronRight
                    className={`w-3 h-3 text-nero-text-muted transition-transform ${expanded ? 'rotate-90' : ''}`}
                />
                <FileCode className="w-4 h-4 text-nero-accent" />
                <span className="text-sm text-white font-medium">{fileName}</span>
                {dirPath && (
                    <span className="text-xs text-nero-text-muted truncate">{dirPath}</span>
                )}
                <span className="ml-auto text-xs text-nero-text-muted bg-nero-bg px-1.5 py-0.5 rounded">
                    {results.length}
                </span>
            </button>

            {/* Results */}
            {expanded && (
                <div className="pb-1">
                    {results.map((result, idx) => (
                        <button
                            key={idx}
                            onClick={() => onResultClick(result)}
                            className="flex items-start gap-2 w-full px-6 py-1 hover:bg-nero-border/30 text-left"
                        >
                            <span className="text-xs text-nero-text-muted w-8 text-right flex-shrink-0">
                                {result.line}
                            </span>
                            <HighlightedContext
                                context={result.context}
                                match={result.match}
                                query={query}
                            />
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}

interface HighlightedContextProps {
    context: string
    match: string
    query: string
}

function HighlightedContext({ context, match }: HighlightedContextProps) {
    const parts = context.split(new RegExp(`(${escapeRegex(match)})`, 'gi'))

    return (
        <span className="text-xs text-nero-text font-mono truncate">
            {parts.map((part, idx) =>
                part.toLowerCase() === match.toLowerCase() ? (
                    <span key={idx} className="bg-yellow-500/30 text-yellow-300">{part}</span>
                ) : (
                    <span key={idx}>{part}</span>
                )
            )}
        </span>
    )
}

function escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
