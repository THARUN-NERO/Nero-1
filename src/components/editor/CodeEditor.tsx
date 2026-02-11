/**
 * Code Editor — Enhanced Monaco Integration
 * Features: bracket matching, auto-close, indent guides, find/replace,
 * format document shortcut, smooth cursor, linked editing (tag rename).
 */

import { useRef, useCallback } from 'react'
import Editor, { OnMount, OnChange } from '@monaco-editor/react'
import type { editor } from 'monaco-editor'

interface CodeEditorProps {
    value: string
    language: string
    onChange?: (value: string) => void
    readOnly?: boolean
    height?: string | number
    path?: string
}

// VS Code Dark theme colors
const NERO_DARK_THEME: editor.IStandaloneThemeData = {
    base: 'vs-dark',
    inherit: true,
    rules: [
        { token: 'comment', foreground: '6A9955' },
        { token: 'keyword', foreground: '569CD6' },
        { token: 'string', foreground: 'CE9178' },
        { token: 'number', foreground: 'B5CEA8' },
        { token: 'type', foreground: '4EC9B0' },
        { token: 'function', foreground: 'DCDCAA' },
        { token: 'variable', foreground: '9CDCFE' },
        { token: 'delimiter', foreground: 'D4D4D4' },
        { token: 'operator', foreground: 'D4D4D4' },
        { token: 'tag', foreground: '569CD6' },
        { token: 'attribute.name', foreground: '9CDCFE' },
        { token: 'attribute.value', foreground: 'CE9178' },
    ],
    colors: {
        'editor.background': '#1e1e1e',
        'editor.foreground': '#d4d4d4',
        'editor.lineHighlightBackground': '#2d2d30',
        'editor.selectionBackground': '#264f78',
        'editor.inactiveSelectionBackground': '#3a3d41',
        'editorCursor.foreground': '#aeafad',
        'editorLineNumber.foreground': '#858585',
        'editorLineNumber.activeForeground': '#c6c6c6',
        'editor.selectionHighlightBackground': '#add6ff26',
        'editorIndentGuide.background': '#404040',
        'editorIndentGuide.activeBackground': '#707070',
        'editorBracketMatch.background': '#0064001a',
        'editorBracketMatch.border': '#888888',
        'editorOverviewRuler.bracketMatchForeground': '#a0a0a0',
        'editorGutter.background': '#1e1e1e',
    },
}

export default function CodeEditor({
    value,
    language,
    onChange,
    readOnly = false,
    height = '100%',
    path,
}: CodeEditorProps) {
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)

    const handleEditorMount: OnMount = useCallback((editor, monaco) => {
        editorRef.current = editor

        // Define custom theme
        monaco.editor.defineTheme('nero-dark', NERO_DARK_THEME)
        monaco.editor.setTheme('nero-dark')

        // Configure editor with VS Code-like defaults
        editor.updateOptions({
            fontSize: 14,
            fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
            fontLigatures: true,

            // Minimap
            minimap: { enabled: true, scale: 1, showSlider: 'mouseover' },

            // Scrolling
            scrollBeyondLastLine: false,
            smoothScrolling: true,

            // Layout
            automaticLayout: true,
            padding: { top: 16, bottom: 16 },

            // Editing
            tabSize: 2,
            insertSpaces: true,
            wordWrap: 'on',
            autoIndent: 'full',
            formatOnPaste: true,
            formatOnType: true,

            // Brackets
            matchBrackets: 'always',
            autoClosingBrackets: 'always',
            autoClosingQuotes: 'always',
            autoSurround: 'languageDefined',
            bracketPairColorization: { enabled: true, independentColorPoolPerBracketType: true },
            guides: {
                bracketPairs: true,
                bracketPairsHorizontal: true,
                indentation: true,
                highlightActiveBracketPair: true,
                highlightActiveIndentation: true,
            },

            // Line numbers and highlights
            lineNumbers: 'on',
            renderLineHighlight: 'all',
            renderLineHighlightOnlyWhenFocus: false,

            // Cursor
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            cursorStyle: 'line',

            // Suggestions
            quickSuggestions: true,
            suggestOnTriggerCharacters: true,
            acceptSuggestionOnCommitCharacter: true,
            parameterHints: { enabled: true },

            // Folding
            folding: true,
            foldingStrategy: 'indentation',
            showFoldingControls: 'mouseover',

            // Find
            find: {
                addExtraSpaceOnTop: false,
                autoFindInSelection: 'multiline',
                seedSearchStringFromSelection: 'selection',
            },

            // Misc VS Code defaults
            renderWhitespace: 'selection',
            linkedEditing: true,
            colorDecorators: true,
            dragAndDrop: true,
            emptySelectionClipboard: true,
            copyWithSyntaxHighlighting: true,
            stickyScroll: { enabled: true },
        })

        // Add keyboard shortcut: Format Document (Ctrl+Shift+F)
        editor.addAction({
            id: 'nero-format-document',
            label: 'Format Document',
            keybindings: [
                monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyF,
            ],
            run: (ed) => {
                ed.getAction('editor.action.formatDocument')?.run()
            },
        })

        // Focus the editor
        editor.focus()
    }, [])

    const handleChange: OnChange = useCallback((value) => {
        if (onChange && value !== undefined) {
            onChange(value)
        }
    }, [onChange])

    // Map language to Monaco language ID
    const getMonacoLanguage = (lang: string): string => {
        const mapping: Record<string, string> = {
            'tsx': 'typescript',
            'jsx': 'javascript',
            'ts': 'typescript',
            'js': 'javascript',
            'typescript': 'typescript',
            'javascript': 'javascript',
            'python': 'python',
            'py': 'python',
            'rust': 'rust',
            'rs': 'rust',
            'go': 'go',
            'java': 'java',
            'c': 'c',
            'cpp': 'cpp',
            'kotlin': 'kotlin',
            'swift': 'swift',
            'ruby': 'ruby',
            'php': 'php',
            'json': 'json',
            'css': 'css',
            'scss': 'scss',
            'less': 'less',
            'html': 'html',
            'xml': 'xml',
            'markdown': 'markdown',
            'md': 'markdown',
            'yaml': 'yaml',
            'yml': 'yaml',
            'toml': 'ini',
            'ini': 'ini',
            'sql': 'sql',
            'shell': 'shell',
            'bash': 'shell',
            'dockerfile': 'dockerfile',
            'plaintext': 'plaintext',
            'text': 'plaintext',
        }
        return mapping[lang.toLowerCase()] || 'plaintext'
    }

    return (
        <div className="h-full w-full bg-nero-bg">
            <Editor
                height={height}
                language={getMonacoLanguage(language)}
                value={value}
                onChange={handleChange}
                onMount={handleEditorMount}
                path={path}
                options={{
                    readOnly,
                    domReadOnly: readOnly,
                }}
                loading={
                    <div className="flex items-center justify-center h-full text-nero-text-muted">
                        <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-nero-accent border-t-transparent rounded-full animate-spin" />
                            Loading editor...
                        </div>
                    </div>
                }
            />
        </div>
    )
}
