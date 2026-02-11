/**
 * Settings Panel — Full IDE Settings UI
 * Editor preferences, theme, keybindings display, and general options.
 */

import { useState } from 'react'
import {
    Settings,
    X,
    Palette,
    Keyboard,
    Monitor,
    Code2,
    Check,
} from 'lucide-react'
import { getAllShortcuts, formatShortcut } from '../../services/keyboardShortcuts'

interface SettingsPanelProps {
    isOpen: boolean
    onClose: () => void
}

type SettingsTab = 'editor' | 'theme' | 'keybindings' | 'general'

// ─── Default Setting Values ─────────────────────────────────────────

interface EditorSettings {
    fontSize: number
    fontFamily: string
    tabSize: number
    wordWrap: boolean
    minimap: boolean
    lineNumbers: boolean
    formatOnSave: boolean
    formatOnPaste: boolean
    bracketPairColorization: boolean
    autoSave: 'off' | 'afterDelay' | 'onFocusChange'
    autoSaveDelay: number
    stickyScroll: boolean
    cursorStyle: 'line' | 'block' | 'underline'
    renderWhitespace: 'none' | 'selection' | 'all'
}

const DEFAULT_SETTINGS: EditorSettings = {
    fontSize: 14,
    fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
    tabSize: 2,
    wordWrap: true,
    minimap: true,
    lineNumbers: true,
    formatOnSave: false,
    formatOnPaste: true,
    bracketPairColorization: true,
    autoSave: 'off',
    autoSaveDelay: 1000,
    stickyScroll: true,
    cursorStyle: 'line',
    renderWhitespace: 'selection',
}

function loadSettings(): EditorSettings {
    try {
        const saved = localStorage.getItem('nero-editor-settings')
        if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) }
    } catch { /* ignore */ }
    return DEFAULT_SETTINGS
}

function saveSettings(settings: EditorSettings) {
    localStorage.setItem('nero-editor-settings', JSON.stringify(settings))
}

// ─── Component ──────────────────────────────────────────────────────

export default function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
    const [activeTab, setActiveTab] = useState<SettingsTab>('editor')
    const [settings, setSettings] = useState<EditorSettings>(loadSettings)
    const [saved, setSaved] = useState(false)

    if (!isOpen) return null

    const updateSetting = <K extends keyof EditorSettings>(key: K, value: EditorSettings[K]) => {
        const next = { ...settings, [key]: value }
        setSettings(next)
        saveSettings(next)
        setSaved(true)
        setTimeout(() => setSaved(false), 1500)
    }

    const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
        { id: 'editor', label: 'Editor', icon: <Code2 className="w-4 h-4" /> },
        { id: 'theme', label: 'Theme', icon: <Palette className="w-4 h-4" /> },
        { id: 'keybindings', label: 'Keybindings', icon: <Keyboard className="w-4 h-4" /> },
        { id: 'general', label: 'General', icon: <Monitor className="w-4 h-4" /> },
    ]

    const shortcuts = getAllShortcuts()

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-nero-sidebar border border-nero-border rounded-xl shadow-2xl w-[700px] max-h-[80vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3 border-b border-nero-border">
                    <div className="flex items-center gap-2">
                        <Settings className="w-5 h-5 text-nero-accent" />
                        <span className="text-white font-semibold">Settings</span>
                        {saved && (
                            <span className="flex items-center gap-1 text-xs text-green-400 ml-2">
                                <Check className="w-3 h-3" /> Saved
                            </span>
                        )}
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded hover:bg-nero-border transition-colors">
                        <X className="w-4 h-4 text-nero-text-muted" />
                    </button>
                </div>

                <div className="flex flex-1 overflow-hidden">
                    {/* Sidebar Tabs */}
                    <div className="w-44 border-r border-nero-border py-2">
                        {tabs.map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 w-full px-4 py-2 text-sm transition-colors ${activeTab === tab.id
                                    ? 'text-white bg-nero-accent/15 border-r-2 border-nero-accent'
                                    : 'text-nero-text-muted hover:text-white hover:bg-nero-border/30'
                                    }`}
                            >
                                {tab.icon}
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-5">
                        {activeTab === 'editor' && (
                            <div className="space-y-5">
                                <h3 className="text-white font-medium text-sm mb-3">Editor Settings</h3>

                                {/* Font Size */}
                                <SettingRow label="Font Size" description="Controls the font size in pixels">
                                    <input
                                        type="number"
                                        min={10}
                                        max={32}
                                        value={settings.fontSize}
                                        onChange={(e) => updateSetting('fontSize', Number(e.target.value))}
                                        className="w-20 bg-nero-bg border border-nero-border rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-nero-accent"
                                    />
                                </SettingRow>

                                {/* Font Family */}
                                <SettingRow label="Font Family" description="Controls the editor font family">
                                    <select
                                        value={settings.fontFamily}
                                        onChange={(e) => updateSetting('fontFamily', e.target.value)}
                                        className="bg-nero-bg border border-nero-border rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-nero-accent"
                                    >
                                        <option value="'JetBrains Mono', 'Fira Code', Consolas, monospace">JetBrains Mono</option>
                                        <option value="'Fira Code', Consolas, monospace">Fira Code</option>
                                        <option value="'Cascadia Code', Consolas, monospace">Cascadia Code</option>
                                        <option value="Consolas, monospace">Consolas</option>
                                        <option value="'Source Code Pro', monospace">Source Code Pro</option>
                                    </select>
                                </SettingRow>

                                {/* Tab Size */}
                                <SettingRow label="Tab Size" description="The number of spaces a tab is equal to">
                                    <select
                                        value={settings.tabSize}
                                        onChange={(e) => updateSetting('tabSize', Number(e.target.value))}
                                        className="bg-nero-bg border border-nero-border rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-nero-accent"
                                    >
                                        <option value={2}>2</option>
                                        <option value={4}>4</option>
                                        <option value={8}>8</option>
                                    </select>
                                </SettingRow>

                                {/* Cursor Style */}
                                <SettingRow label="Cursor Style" description="Controls the cursor style">
                                    <select
                                        value={settings.cursorStyle}
                                        onChange={(e) => updateSetting('cursorStyle', e.target.value as any)}
                                        className="bg-nero-bg border border-nero-border rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-nero-accent"
                                    >
                                        <option value="line">Line</option>
                                        <option value="block">Block</option>
                                        <option value="underline">Underline</option>
                                    </select>
                                </SettingRow>

                                {/* Render Whitespace */}
                                <SettingRow label="Render Whitespace" description="Controls how whitespace is shown">
                                    <select
                                        value={settings.renderWhitespace}
                                        onChange={(e) => updateSetting('renderWhitespace', e.target.value as any)}
                                        className="bg-nero-bg border border-nero-border rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-nero-accent"
                                    >
                                        <option value="none">None</option>
                                        <option value="selection">Selection</option>
                                        <option value="all">All</option>
                                    </select>
                                </SettingRow>

                                {/* Toggles */}
                                <ToggleSetting label="Word Wrap" description="Controls how lines wrap" value={settings.wordWrap} onChange={(v) => updateSetting('wordWrap', v)} />
                                <ToggleSetting label="Minimap" description="Controls whether the minimap is shown" value={settings.minimap} onChange={(v) => updateSetting('minimap', v)} />
                                <ToggleSetting label="Line Numbers" description="Controls the display of line numbers" value={settings.lineNumbers} onChange={(v) => updateSetting('lineNumbers', v)} />
                                <ToggleSetting label="Format on Save" description="Format the file when saving" value={settings.formatOnSave} onChange={(v) => updateSetting('formatOnSave', v)} />
                                <ToggleSetting label="Format on Paste" description="Format pasted content" value={settings.formatOnPaste} onChange={(v) => updateSetting('formatOnPaste', v)} />
                                <ToggleSetting label="Bracket Pair Colorization" description="Colorize matching bracket pairs" value={settings.bracketPairColorization} onChange={(v) => updateSetting('bracketPairColorization', v)} />
                                <ToggleSetting label="Sticky Scroll" description="Show nested scopes at the top of the editor" value={settings.stickyScroll} onChange={(v) => updateSetting('stickyScroll', v)} />
                            </div>
                        )}

                        {activeTab === 'theme' && (
                            <div className="space-y-5">
                                <h3 className="text-white font-medium text-sm mb-3">Theme</h3>
                                <div className="grid grid-cols-2 gap-3">
                                    {['Nero Dark', 'VS Code Dark', 'One Dark Pro', 'GitHub Dark'].map(theme => (
                                        <button
                                            key={theme}
                                            className={`p-4 rounded-lg border transition-colors text-left ${theme === 'Nero Dark'
                                                ? 'border-nero-accent bg-nero-accent/10'
                                                : 'border-nero-border hover:border-nero-text-muted'
                                                }`}
                                        >
                                            <div className="text-sm text-white font-medium mb-1">{theme}</div>
                                            <div className="flex gap-1">
                                                <div className="w-4 h-4 rounded bg-[#1e1e1e]" />
                                                <div className="w-4 h-4 rounded bg-[#569CD6]" />
                                                <div className="w-4 h-4 rounded bg-[#CE9178]" />
                                                <div className="w-4 h-4 rounded bg-[#6A9955]" />
                                                <div className="w-4 h-4 rounded bg-[#DCDCAA]" />
                                            </div>
                                            {theme === 'Nero Dark' && (
                                                <span className="text-xs text-nero-accent mt-1 block">Active</span>
                                            )}
                                        </button>
                                    ))}
                                </div>
                                <p className="text-xs text-nero-text-muted mt-2">
                                    More themes coming soon. Currently using the Nero Dark theme.
                                </p>
                            </div>
                        )}

                        {activeTab === 'keybindings' && (
                            <div className="space-y-3">
                                <h3 className="text-white font-medium text-sm mb-3">Keyboard Shortcuts</h3>
                                <div className="space-y-1">
                                    {shortcuts.length > 0 ? shortcuts.map((s, i) => (
                                        <div key={i} className="flex items-center justify-between py-2 px-3 rounded hover:bg-nero-border/30 transition-colors">
                                            <span className="text-sm text-white">{s.description}</span>
                                            <kbd className="px-2 py-0.5 rounded bg-nero-bg border border-nero-border text-xs text-nero-text-muted font-mono">
                                                {formatShortcut(s)}
                                            </kbd>
                                        </div>
                                    )) : (
                                        <div className="space-y-1">
                                            {[
                                                { desc: 'Save file', keys: 'Ctrl + S' },
                                                { desc: 'Save all files', keys: 'Ctrl + Shift + S' },
                                                { desc: 'Close tab', keys: 'Ctrl + W' },
                                                { desc: 'Toggle sidebar', keys: 'Ctrl + B' },
                                                { desc: 'Search in files', keys: 'Ctrl + F' },
                                                { desc: 'Command palette', keys: 'Ctrl + Shift + P' },
                                                { desc: 'Toggle terminal', keys: 'Ctrl + `' },
                                                { desc: 'Format document', keys: 'Ctrl + Shift + F' },
                                                { desc: 'New file', keys: 'Ctrl + N' },
                                                { desc: 'Undo', keys: 'Ctrl + Z' },
                                                { desc: 'Redo', keys: 'Ctrl + Y' },
                                            ].map(({ desc, keys }) => (
                                                <div key={desc} className="flex items-center justify-between py-2 px-3 rounded hover:bg-nero-border/30 transition-colors">
                                                    <span className="text-sm text-white">{desc}</span>
                                                    <kbd className="px-2 py-0.5 rounded bg-nero-bg border border-nero-border text-xs text-nero-text-muted font-mono">
                                                        {keys}
                                                    </kbd>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {activeTab === 'general' && (
                            <div className="space-y-5">
                                <h3 className="text-white font-medium text-sm mb-3">General</h3>

                                <SettingRow label="Auto Save" description="Controls when files are auto-saved">
                                    <select
                                        value={settings.autoSave}
                                        onChange={(e) => updateSetting('autoSave', e.target.value as any)}
                                        className="bg-nero-bg border border-nero-border rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-nero-accent"
                                    >
                                        <option value="off">Off</option>
                                        <option value="afterDelay">After Delay</option>
                                        <option value="onFocusChange">On Focus Change</option>
                                    </select>
                                </SettingRow>

                                {settings.autoSave === 'afterDelay' && (
                                    <SettingRow label="Auto Save Delay" description="Delay in milliseconds before auto-saving">
                                        <input
                                            type="number"
                                            min={100}
                                            max={10000}
                                            step={100}
                                            value={settings.autoSaveDelay}
                                            onChange={(e) => updateSetting('autoSaveDelay', Number(e.target.value))}
                                            className="w-24 bg-nero-bg border border-nero-border rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-nero-accent"
                                        />
                                    </SettingRow>
                                )}

                                <div className="pt-4 border-t border-nero-border">
                                    <h4 className="text-white font-medium text-sm mb-2">About</h4>
                                    <div className="text-xs text-nero-text-muted space-y-1">
                                        <p>Nero IDE v1.0.0</p>
                                        <p>AI-Powered Project Builder</p>
                                        <p>Built with Tauri + React + Monaco Editor</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

// ─── Setting Row Components ─────────────────────────────────────────

function SettingRow({ label, description, children }: {
    label: string
    description: string
    children: React.ReactNode
}) {
    return (
        <div className="flex items-start justify-between gap-4">
            <div>
                <p className="text-sm text-white">{label}</p>
                <p className="text-xs text-nero-text-muted">{description}</p>
            </div>
            {children}
        </div>
    )
}

function ToggleSetting({ label, description, value, onChange }: {
    label: string
    description: string
    value: boolean
    onChange: (value: boolean) => void
}) {
    return (
        <div className="flex items-start justify-between gap-4">
            <div>
                <p className="text-sm text-white">{label}</p>
                <p className="text-xs text-nero-text-muted">{description}</p>
            </div>
            <button
                onClick={() => onChange(!value)}
                className={`relative w-10 h-5 rounded-full transition-colors shrink-0 ${value ? 'bg-nero-accent' : 'bg-nero-border'
                    }`}
            >
                <span
                    className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${value ? 'translate-x-5' : 'translate-x-0'
                        }`}
                />
            </button>
        </div>
    )
}
