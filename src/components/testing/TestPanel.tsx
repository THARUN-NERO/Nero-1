import { useState, useMemo } from 'react'
import { TestTube, Copy, CheckCircle, Play, FileCode, ChevronDown, ChevronUp } from 'lucide-react'
import { extractFunctions, generateTestSuite, TestGenerationOptions, ExtractedFunction } from '../../services/testGenerator'

interface TestPanelProps {
    code: string
    filePath: string
    language?: string
}

export default function TestPanel({ code, filePath, language = 'typescript' }: TestPanelProps) {
    const [options, setOptions] = useState<TestGenerationOptions>({
        framework: 'vitest',
        language: language as 'typescript' | 'javascript' | 'python',
        includeEdgeCases: true,
        includeMocks: true,
        testType: 'unit'
    })
    const [generatedTests, setGeneratedTests] = useState<string | null>(null)
    const [copied, setCopied] = useState(false)
    const [showFunctions, setShowFunctions] = useState(false)

    const functions = useMemo(() => extractFunctions(code), [code])
    const exportedFunctions = useMemo(() => functions.filter(f => f.isExported), [functions])

    const handleGenerate = () => {
        const tests = generateTestSuite(code, filePath, options)
        setGeneratedTests(tests)
    }

    const handleCopy = async () => {
        if (!generatedTests) return
        await navigator.clipboard.writeText(generatedTests)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <TestTube className="w-5 h-5 text-green-400" />
                    <span className="font-medium text-white">Test Generator</span>
                </div>
                <span className="text-sm text-nero-text-muted">
                    {exportedFunctions.length} testable function{exportedFunctions.length !== 1 ? 's' : ''}
                </span>
            </div>

            {/* Detected Functions */}
            <div className="bg-nero-bg rounded-lg border border-nero-border">
                <button
                    onClick={() => setShowFunctions(!showFunctions)}
                    className="w-full flex items-center justify-between p-3 text-left"
                >
                    <div className="flex items-center gap-2">
                        <FileCode className="w-4 h-4 text-nero-text-muted" />
                        <span className="text-sm text-white">Detected Functions</span>
                    </div>
                    {showFunctions ? (
                        <ChevronUp className="w-4 h-4 text-nero-text-muted" />
                    ) : (
                        <ChevronDown className="w-4 h-4 text-nero-text-muted" />
                    )}
                </button>

                {showFunctions && (
                    <div className="border-t border-nero-border p-3 space-y-2">
                        {functions.length === 0 ? (
                            <p className="text-sm text-nero-text-muted">No functions detected</p>
                        ) : (
                            functions.map((func, idx) => (
                                <FunctionItem key={idx} func={func} />
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Options */}
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs text-nero-text-muted mb-1">Framework</label>
                    <select
                        value={options.framework}
                        onChange={e => setOptions(prev => ({ ...prev, framework: e.target.value as any }))}
                        className="w-full px-3 py-2 bg-nero-bg border border-nero-border rounded text-white text-sm"
                    >
                        <option value="vitest">Vitest</option>
                        <option value="jest">Jest</option>
                        <option value="mocha">Mocha</option>
                        <option value="pytest">Pytest</option>
                    </select>
                </div>
                <div>
                    <label className="block text-xs text-nero-text-muted mb-1">Test Type</label>
                    <select
                        value={options.testType}
                        onChange={e => setOptions(prev => ({ ...prev, testType: e.target.value as any }))}
                        className="w-full px-3 py-2 bg-nero-bg border border-nero-border rounded text-white text-sm"
                    >
                        <option value="unit">Unit Tests</option>
                        <option value="integration">Integration</option>
                        <option value="e2e">E2E</option>
                    </select>
                </div>
            </div>

            <div className="flex gap-3">
                <label className="flex items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={options.includeEdgeCases}
                        onChange={e => setOptions(prev => ({ ...prev, includeEdgeCases: e.target.checked }))}
                        className="rounded"
                    />
                    <span className="text-nero-text-muted">Edge Cases</span>
                </label>
                <label className="flex items-center gap-2 text-sm">
                    <input
                        type="checkbox"
                        checked={options.includeMocks}
                        onChange={e => setOptions(prev => ({ ...prev, includeMocks: e.target.checked }))}
                        className="rounded"
                    />
                    <span className="text-nero-text-muted">Include Mocks</span>
                </label>
            </div>

            {/* Generate Button */}
            <button
                onClick={handleGenerate}
                disabled={functions.length === 0}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white rounded-lg transition-colors"
            >
                <Play className="w-4 h-4" />
                Generate Tests
            </button>

            {/* Generated Tests */}
            {generatedTests && (
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-nero-text-muted">Generated Test Suite</span>
                        <button
                            onClick={handleCopy}
                            className="flex items-center gap-1 px-3 py-1.5 bg-nero-border hover:bg-nero-text-muted/20 text-white text-sm rounded transition-colors"
                        >
                            {copied ? (
                                <>
                                    <CheckCircle className="w-3.5 h-3.5 text-green-400" />
                                    Copied!
                                </>
                            ) : (
                                <>
                                    <Copy className="w-3.5 h-3.5" />
                                    Copy
                                </>
                            )}
                        </button>
                    </div>
                    <pre className="p-4 bg-nero-bg rounded-lg text-sm overflow-x-auto max-h-96 border border-nero-border">
                        <code className="text-nero-text">{generatedTests}</code>
                    </pre>
                </div>
            )}
        </div>
    )
}

function FunctionItem({ func }: { func: ExtractedFunction }) {
    const params = func.params.map(p => {
        let str = p.name
        if (p.optional) str += '?'
        if (p.type) str += `: ${p.type}`
        return str
    }).join(', ')

    return (
        <div className="flex items-center justify-between p-2 bg-nero-sidebar rounded">
            <div className="flex items-center gap-2">
                <span className={`text-xs px-1.5 py-0.5 rounded ${func.isAsync ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'
                    }`}>
                    {func.isAsync ? 'async' : 'fn'}
                </span>
                <code className="text-sm text-white">{func.name}</code>
                <span className="text-nero-text-muted text-sm">({params})</span>
            </div>
            {func.isExported && (
                <span className="text-xs text-green-400">exported</span>
            )}
        </div>
    )
}
